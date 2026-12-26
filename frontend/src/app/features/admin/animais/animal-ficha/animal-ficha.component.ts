import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  AdocaoRespostaDto,
  AdocaoService,
  AnimalRespostaDto,
  AnimalService,
  AnimalVinculosDto,
  EspecieAnimal,
  FotoService,
  SexoAnimal,
  StatusAdocao,
  StatusAnimal,
  VacinaRespostaDto,
  VacinaService,
} from '@app/core/api';
import {
  ROTULO_SEXO,
  ROTULO_STATUS_ANIMAL,
  SEXOS,
  STATUS_ANIMAL,
} from '@app/core/models';
import { mensagemErro } from '@app/core/http/error.interceptor';
import { contemLink } from '@app/core/http/contem-link.util';
import { FotoResponsivaDirective } from '@app/shared/components/foto-responsiva/foto-responsiva.directive';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
  ConfirmDialogItem,
  LoadingComponent,
  SeloComponent,
  SeloCor,
  StatusAdocaoBadgeComponent,
  StatusAnimalBadgeComponent,
} from '@app/shared/components';
import { AnimalFotosComponent } from '../animal-fotos/animal-fotos.component';
import {
  AdocaoStatusDialogComponent,
  AdocaoStatusDialogResultado,
} from '../../adocoes/adocao-status-dialog/adocao-status-dialog.component';

/** Abas da ficha, na ordem em que aparecem. O nome é persistido no query param `?aba=`. */
const ABAS = ['resumo', 'fotos', 'vacinas', 'candidaturas'] as const;

/** Aba da ficha como aparece na barra: rótulo com a contagem e, opcionalmente, um alerta. */
interface AbaFicha {
  id: (typeof ABAS)[number];
  rotulo: string;
  /** Texto do pontinho de alerta (ex.: "1 dose atrasada"); sem alerta, `null`. */
  alerta: string | null;
}

/** Prazo da próxima dose de uma vacina, para o selo da carteira. */
interface PrazoVacina {
  cor: SeloCor;
  rotulo: string;
}

/** Caixas de saúde/situação editadas na aba Resumo. */
type CampoSaude = 'castrado' | 'vermifugado' | 'felvPositivo' | 'ativo';

/**
 * Ficha completa do animal (área administrativa) — o lugar único do animal no
 * admin: leitura, cadastro e edição no mesmo componente.
 *
 * - `/admin/animais/:id` — leitura: cabeçalho de identidade + abas de Resumo,
 *   Fotos, Vacinas e Candidaturas. O botão "Editar" (ou `?editar=1`) habilita
 *   os campos **no próprio layout da ficha** (nome/status/sexo/idade no
 *   cabeçalho — sem espécie nem porte: a ONG atende só gatos; descrição/saúde/situação na aba Resumo); salvar ou
 *   cancelar volta para a leitura.
 * - `/admin/animais/novo` — criação: só o formulário (as abas precisam de um
 *   id existente); ao salvar segue para a ficha do animal novo na aba Fotos.
 */
@Component({
  selector: 'app-animal-ficha',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FotoResponsivaDirective,
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatRadioModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    LoadingComponent,
    SeloComponent,
    StatusAnimalBadgeComponent,
    StatusAdocaoBadgeComponent,
    AnimalFotosComponent,
  ],
  templateUrl: './animal-ficha.component.html',
  styleUrl: './animal-ficha.component.scss',
})
export class AnimalFichaComponent {
  private fb = inject(FormBuilder);
  private animalService = inject(AnimalService);
  private vacinaService = inject(VacinaService);
  private adocaoService = inject(AdocaoService);
  private fotoService = inject(FotoService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private snackbar = inject(MatSnackBar);

  /** Aviso quando a mensagem do adotante tem endereço de site (só avisa — nunca vira link). */
  readonly contemLink = contemLink;

  /** Id do animal vindo da rota `/admin/animais/:id`; ausente em `/admin/animais/novo`. */
  readonly id = input<string>();
  /** Aba ativa vinda do query param `?aba=` (F5 e deep-link preservam a aba). */
  readonly aba = input<string>();
  /** Query param `?editar=1`: abre a ficha já em modo de edição (lápis das listas). */
  readonly editar = input<string>();

  /** True em `/admin/animais/novo` — só o formulário aparece. */
  readonly criando = computed(() => this.id() === undefined);
  /** True enquanto o formulário inline está aberto (edição de um animal existente). */
  readonly editando = signal(false);

  readonly animalId = computed(() => Number(this.id()));
  readonly abaSelecionada = computed(() => {
    const indice = ABAS.indexOf((this.aba() ?? 'resumo') as (typeof ABAS)[number]);
    return indice === -1 ? 0 : indice;
  });

  // Opções dos selects e rótulos amigáveis.
  readonly sexos = SEXOS;
  readonly statusOpcoes = STATUS_ANIMAL;
  readonly rotuloSexo = ROTULO_SEXO;
  readonly rotuloStatus = ROTULO_STATUS_ANIMAL;
  /** Botão "Registrar candidatura" só aparece para animal disponível (regra do backend). */
  readonly statusDisponivel = StatusAnimal.Disponivel;

  readonly animal = signal<AnimalRespostaDto | null>(null);
  readonly vacinas = signal<VacinaRespostaDto[]>([]);
  readonly candidaturas = signal<AdocaoRespostaDto[]>([]);
  /** Quantidade de fotos — rótulo da aba Fotos (a galeria em si é do `AnimalFotosComponent`). */
  readonly qtdFotos = signal(0);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);

  readonly salvando = signal(false);
  readonly excluindo = signal(false);
  readonly erroForm = signal<string | null>(null);
  /** Já houve uma tentativa de enviar com erro — liga o resumo "Confira os N campos destacados". */
  private readonly tentouEnviar = signal(false);

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    sexo: [null as SexoAnimal | null, Validators.required],
    idadeAproximada: ['', [Validators.maxLength(50)]],
    descricao: [''],
    status: [StatusAnimal.Disponivel as StatusAnimal, Validators.required],
    castrado: [false],
    vermifugado: [false],
    felvPositivo: [false],
    ativo: [true],
  });

  /** Caixas "Sim/Não" da aba Resumo em edição. */
  /** Sim/Não de saúde no cadastro (o "ativo" só aparece na edição). */
  readonly cuidadosCadastro: { campo: Exclude<CampoSaude, 'ativo'>; rotulo: string }[] = [
    { campo: 'castrado', rotulo: 'Castrado' },
    { campo: 'vermifugado', rotulo: 'Vermifugado' },
    { campo: 'felvPositivo', rotulo: 'FeLV+' },
  ];

  readonly controlesSaude: { campo: CampoSaude; rotulo: string }[] = [
    { campo: 'castrado', rotulo: 'Castrado' },
    { campo: 'vermifugado', rotulo: 'Vermifugado' },
    { campo: 'felvPositivo', rotulo: 'FeLV+' },
    { campo: 'ativo', rotulo: 'Ativo' },
  ];

  readonly candidaturasPendentes = computed(
    () => this.candidaturas().filter((c) => c.status === StatusAdocao.Pendente).length,
  );

  /** Doses de reforço já vencidas — alimenta o alerta da aba Vacinas e o resumo da carteira. */
  readonly dosesAtrasadas = computed(() => this.vacinas().filter((v) => this.doseVencida(v)).length);

  readonly abas = computed<AbaFicha[]>(() => {
    const atrasadas = this.dosesAtrasadas();
    return [
      { id: 'resumo', rotulo: 'Resumo', alerta: null },
      { id: 'fotos', rotulo: `Fotos (${this.qtdFotos()})`, alerta: null },
      {
        id: 'vacinas',
        rotulo: `Vacinas (${this.vacinas().length})`,
        alerta: atrasadas ? (atrasadas === 1 ? '1 dose atrasada' : `${atrasadas} doses atrasadas`) : null,
      },
      { id: 'candidaturas', rotulo: `Candidaturas (${this.candidaturas().length})`, alerta: null },
    ];
  });

  /** "3 registros · 1 dose atrasada" — subtítulo da carteira de vacinação. */
  readonly resumoVacinas = computed(() => {
    const total = this.vacinas().length;
    const atrasadas = this.dosesAtrasadas();
    const partes = [total === 1 ? '1 registro' : `${total} registros`];
    if (atrasadas) {
      partes.push(atrasadas === 1 ? '1 dose atrasada' : `${atrasadas} doses atrasadas`);
    }
    return partes.join(' · ');
  });

  /** "2 candidaturas · 1 aguardando análise" — subtítulo da aba Candidaturas. */
  readonly resumoCandidaturas = computed(() => {
    const total = this.candidaturas().length;
    const pendentes = this.candidaturasPendentes();
    const partes = [total === 1 ? '1 candidatura' : `${total} candidaturas`];
    if (pendentes) {
      partes.push(`${pendentes} aguardando análise`);
    }
    return partes.join(' · ');
  });

  // Referências fixas de "hoje" para destacar doses vencidas/próximas — strings
  // "yyyy-MM-dd" comparam corretamente na ordem lexicográfica.
  private readonly hojeIso = this.dataIso(this.diasAPartirDeHoje(0));
  private readonly em30DiasIso = this.dataIso(this.diasAPartirDeHoje(30));

  constructor() {
    effect(() => {
      const id = this.animalId();
      if (id) {
        this.carregar(id);
      } else {
        // Modo criação: não há nada para buscar, só o formulário.
        this.carregando.set(false);
      }
    });

    // Lápis das listas chega com `?editar=1` — abre direto no formulário.
    effect(() => {
      if (this.editar() && !this.criando()) {
        this.editando.set(true);
      }
    });
  }

  /** "Fêmea · 4 meses" — linha de dados da etiqueta (sem espécie nem porte: a ONG atende só gatos). */
  metaAnimal(a: AnimalRespostaDto): string {
    return [
      a.sexo ? ROTULO_SEXO[a.sexo] : '',
      a.idadeAproximada ?? '',
    ]
      .filter(Boolean)
      .join(' · ');
  }

  /** Setas/Home/End movem entre as abas (padrão de `role="tablist"`). */
  aoTeclarAba(evento: KeyboardEvent, indice: number): void {
    const ultimo = ABAS.length - 1;
    const destinos: Record<string, number> = {
      ArrowRight: indice === ultimo ? 0 : indice + 1,
      ArrowLeft: indice === 0 ? ultimo : indice - 1,
      Home: 0,
      End: ultimo,
    };
    const destino = destinos[evento.key];
    if (destino === undefined) {
      return;
    }
    evento.preventDefault();
    this.aoTrocarAba(destino);
    document.getElementById(`ficha-aba-${ABAS[destino]}`)?.focus();
  }

  /** A galeria mudou (envio, exclusão, nova principal): atualiza a contagem e a foto da etiqueta. */
  aoAlterarFotos(quantidade: number): void {
    this.qtdFotos.set(quantidade);
    this.animalService
      .animalObterPorId({ id: this.animalId() })
      .pipe(
        map((r) => r.dados ?? null),
        catchError(() => of(null)),
      )
      .subscribe((animal) => {
        if (animal) {
          this.animal.set(animal);
        }
      });
  }

  /** Persiste a aba escolhida na URL (sem poluir o histórico de navegação). */
  aoTrocarAba(indice: number): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { aba: indice === 0 ? null : ABAS[indice] },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  /** Habilita os campos da ficha para edição, com os dados atuais do animal. */
  iniciarEdicao(): void {
    const animal = this.animal();
    if (animal) {
      this.preencherForm(animal);
    }
    this.erroForm.set(null);
    this.editando.set(true);
    // Descrição e saúde ficam na aba Resumo — leva a pessoa até os campos.
    this.aoTrocarAba(0);
  }

  /** Fecha o formulário sem salvar e volta para a leitura. */
  cancelarEdicao(): void {
    const animal = this.animal();
    if (animal) {
      this.preencherForm(animal);
    }
    this.erroForm.set(null);
    this.editando.set(false);
    this.limparParamEditar();
  }

  /** Quantos campos estão inválidos depois de uma tentativa de envio (resumo do topo do cadastro). */
  camposComErro(): number {
    if (!this.tentouEnviar()) {
      return 0;
    }
    return Object.values(this.form.controls).filter((c) => c.invalid).length;
  }

  enviar(): void {
    if (this.form.invalid) {
      this.tentouEnviar.set(true);
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.erroForm.set(null);
    // Campos travados enquanto salva (o Figma mostra o cadastro "Salvando" assim).
    this.form.disable();

    if (this.criando()) {
      this.animalService
        .animalCriar({
          animalCreateDto: {
            nome: v.nome,
            // A ONG atende só gatos: o painel não pergunta espécie nem porte.
            especie: EspecieAnimal.Gato,
            sexo: v.sexo!,
            idadeAproximada: v.idadeAproximada || undefined,
            descricao: v.descricao || undefined,
            status: v.status,
            castrado: v.castrado,
            vermifugado: v.vermifugado,
            felvPositivo: v.felvPositivo,
          },
        })
        .subscribe({
          next: (r) => {
            this.salvando.set(false);
            this.form.enable();
            this.snackbar.open(
              `Animal "${r.dados?.nome}" cadastrado! Adicione fotos para ele aparecer bem na vitrine.`,
              'Fechar',
              { duration: 6000 },
            );
            const novoId = r.dados?.id;
            if (novoId) {
              // Segue para a ficha do animal novo, já na aba de fotos.
              this.router.navigate(['/admin/animais', novoId], { queryParams: { aba: 'fotos' } });
            } else {
              this.router.navigateByUrl('/admin/animais');
            }
          },
          error: (err) => {
            this.salvando.set(false);
            this.form.enable();
            this.erroForm.set(mensagemErro(err, 'Não foi possível cadastrar o animal.'));
          },
        });
      return;
    }

    this.animalService
      .animalAtualizar({
        id: this.animalId(),
        animalUpdateDto: {
          nome: v.nome,
          especie: EspecieAnimal.Gato,
          sexo: v.sexo!,
          // Sem campo na tela: mantém o porte que já estava gravado (animais antigos).
          porte: this.animal()?.porte ?? undefined,
          idadeAproximada: v.idadeAproximada || undefined,
          descricao: v.descricao || undefined,
          status: v.status,
          castrado: v.castrado,
          vermifugado: v.vermifugado,
          felvPositivo: v.felvPositivo,
          ativo: v.ativo,
        },
      })
      .subscribe({
        next: (r) => {
          this.salvando.set(false);
          this.form.enable();
          this.snackbar.open(`Animal "${r.dados?.nome}" atualizado com sucesso!`, 'Fechar', {
            duration: 4000,
          });
          this.editando.set(false);
          this.limparParamEditar();
          this.carregar(this.animalId());
        },
        error: (err) => {
          this.salvando.set(false);
          this.form.enable();
          this.erroForm.set(mensagemErro(err, 'Não foi possível salvar o animal.'));
        },
      });
  }

  /**
   * Antes de excluir, consulta o que está vinculado ao animal (adoções, vacinas, fotos).
   * Sem vínculos, abre a confirmação simples; com vínculos, abre a mesma modal listando o que
   * será apagado junto — só depois de confirmar a exclusão é feita com `excluirVinculos`.
   * Só disponível no modo de edição.
   */
  confirmarExclusao(): void {
    this.excluindo.set(true);
    this.erroForm.set(null);

    this.animalService.animalObterVinculos({ id: this.animalId() }).subscribe({
      next: (r) => {
        this.excluindo.set(false);
        this.abrirConfirmacaoExclusao(r.dados ?? {});
      },
      error: (err) => {
        this.excluindo.set(false);
        this.erroForm.set(mensagemErro(err, 'Não foi possível verificar os vínculos do animal.'));
      },
    });
  }

  private abrirConfirmacaoExclusao(vinculos: AnimalVinculosDto): void {
    const nome = this.form.controls.nome.value;
    const itens = this.itensVinculos(vinculos);
    const temVinculos = itens.length > 0;

    const data: ConfirmDialogData = temVinculos
      ? {
          titulo: 'Excluir animal e vínculos',
          mensagem: `${nome} possui registros vinculados. Tudo isto será excluído junto:`,
          itens,
          rodape: 'Essa ação não pode ser desfeita.',
          textoConfirmar: 'Excluir tudo',
          perigoso: true,
        }
      : {
          titulo: 'Excluir animal',
          pergunta: `Deseja excluir ${nome}?`,
          mensagem: `${nome} não possui registros vinculados.`,
          rodape: 'Essa ação não pode ser desfeita.',
          textoConfirmar: 'Excluir',
          perigoso: true,
        };

    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: data satisfies ConfirmDialogData,
    });

    ref.afterClosed().subscribe((confirmado) => {
      if (confirmado) {
        this.excluir(temVinculos);
      }
    });
  }

  /** Linhas da modal de exclusão: só os tipos de vínculo que o animal realmente tem. */
  private itensVinculos(v: AnimalVinculosDto): ConfirmDialogItem[] {
    const itens: ConfirmDialogItem[] = [];
    if (v.adocoes) {
      itens.push({
        icone: 'description',
        texto: `${v.adocoes} ${v.adocoes === 1 ? 'candidatura' : 'candidaturas'} — o histórico será perdido`,
        destaque: true,
      });
    }
    if (v.vacinas) {
      itens.push({
        icone: 'vaccines',
        texto: `${v.vacinas} ${v.vacinas === 1 ? 'vacina' : 'vacinas'}`,
      });
    }
    if (v.fotos) {
      itens.push({
        icone: 'photo_library',
        texto: `${v.fotos} ${v.fotos === 1 ? 'foto (o arquivo também é apagado)' : 'fotos (os arquivos também são apagados)'}`,
      });
    }
    return itens;
  }

  /** Dose de reforço já vencida (antes de hoje) — destaque em vermelho. */
  doseVencida(vacina: VacinaRespostaDto): boolean {
    return !!vacina.proximaDose && vacina.proximaDose < this.hojeIso;
  }

  /** Dose de reforço na janela dos próximos 30 dias — destaque em alerta. */
  doseProxima(vacina: VacinaRespostaDto): boolean {
    return (
      !!vacina.proximaDose &&
      vacina.proximaDose >= this.hojeIso &&
      vacina.proximaDose <= this.em30DiasIso
    );
  }

  /**
   * Selo do prazo da próxima dose: atrasada (perigo), nos próximos 30 dias (alerta) ou mais
   * adiante (agendada). Sem próxima dose, nenhum selo.
   */
  prazoVacina(vacina: VacinaRespostaDto): PrazoVacina | null {
    if (!vacina.proximaDose) {
      return null;
    }
    if (this.doseVencida(vacina)) {
      return { cor: 'perigo', rotulo: 'Atrasada' };
    }
    if (this.doseProxima(vacina)) {
      return { cor: 'alerta', rotulo: 'Próxima dose' };
    }
    return { cor: 'neutro', rotulo: 'Agendada' };
  }

  /** Mesmo fluxo de alterar status da lista de adoções, recarregando a ficha ao final. */
  alterarStatus(adocao: AdocaoRespostaDto): void {
    const ref = this.dialog.open(AdocaoStatusDialogComponent, {
      data: { adocao },
    });

    ref.afterClosed().subscribe((resultado: AdocaoStatusDialogResultado | undefined) => {
      if (!resultado) {
        return;
      }
      this.adocaoService
        .adocaoAtualizar({
          id: adocao.id!,
          adocaoUpdateDto: { status: resultado.status, observacoes: resultado.observacoes },
        })
        .subscribe({
          next: () => {
            this.snackbar.open('Status da adoção atualizado.', 'Fechar', { duration: 4000 });
            // Recarrega tudo: aprovar/concluir/cancelar também muda o status do animal.
            this.carregar(this.animalId());
          },
          error: (err) => {
            this.snackbar.open(mensagemErro(err, 'Não foi possível atualizar o status.'), 'Fechar', {
              duration: 5000,
            });
          },
        });
    });
  }

  private excluir(excluirVinculos: boolean): void {
    this.excluindo.set(true);
    this.erroForm.set(null);
    this.animalService.animalExcluir({ id: this.animalId(), excluirVinculos }).subscribe({
      next: () => {
        this.snackbar.open('Animal excluído com sucesso.', 'Fechar', { duration: 4000 });
        this.router.navigateByUrl('/admin/animais');
      },
      error: (err) => {
        this.excluindo.set(false);
        this.erroForm.set(mensagemErro(err, 'Não foi possível excluir o animal.'));
      },
    });
  }

  private carregar(id: number): void {
    this.carregando.set(true);
    this.erro.set(null);
    // Mensagem do backend: "Animal não encontrado." (404) ou a genérica de erro interno (500).
    let erroAnimal = 'Não foi possível carregar os dados do animal.';

    forkJoin({
      animal: this.animalService.animalObterPorId({ id }).pipe(
        map((r) => r.dados ?? null),
        catchError((err) => {
          erroAnimal = mensagemErro(err, erroAnimal);
          return of(null);
        }),
      ),
      vacinas: this.vacinaService.vacinaListarPorAnimal({ animalId: id }).pipe(
        map((r) => r.dados ?? []),
        catchError(() => of([] as VacinaRespostaDto[])),
      ),
      candidaturas: this.adocaoService
        .adocaoListar({
          animalId: id,
          tamanhoPagina: 100,
          ordenarPor: 'dataSolicitacao',
          descendente: true,
        })
        .pipe(
          map((r) => r.dados?.itens ?? []),
          catchError(() => of([] as AdocaoRespostaDto[])),
        ),
      qtdFotos: this.fotoService.fotoListarPorAnimal({ animalId: id }).pipe(
        map((r) => r.dados?.length ?? 0),
        catchError(() => of(0)),
      ),
    }).subscribe(({ animal, vacinas, candidaturas, qtdFotos }) => {
      this.carregando.set(false);
      if (!animal) {
        this.erro.set(erroAnimal);
        return;
      }
      this.animal.set(animal);
      this.vacinas.set(vacinas);
      this.candidaturas.set(candidaturas);
      this.qtdFotos.set(qtdFotos);
      this.preencherForm(animal);
    });
  }

  private preencherForm(animal: AnimalRespostaDto): void {
    this.form.patchValue({
      nome: animal.nome ?? '',
      sexo: animal.sexo ?? null,
      idadeAproximada: animal.idadeAproximada ?? '',
      descricao: animal.descricao ?? '',
      status: animal.status ?? StatusAnimal.Disponivel,
      castrado: animal.castrado ?? false,
      vermifugado: animal.vermifugado ?? false,
      felvPositivo: animal.felvPositivo ?? false,
      ativo: animal.ativo ?? true,
    });
  }

  /** Remove o `?editar=1` da URL ao sair do modo de edição. */
  private limparParamEditar(): void {
    if (!this.editar()) {
      return;
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { editar: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  /** Data local deslocada N dias a partir de hoje. */
  private diasAPartirDeHoje(dias: number): Date {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    return d;
  }

  /** Date → "yyyy-MM-dd" local (mesmo padrão de `VacinaFormComponent.paraDataIso`). */
  private dataIso(data: Date): string {
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${data.getFullYear()}-${mes}-${dia}`;
  }
}
