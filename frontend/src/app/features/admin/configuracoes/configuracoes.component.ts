import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, map, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ConfiguracaoOngRespostaDto, ConfiguracaoOngUpdateDto, ConfiguracaoService } from '@app/core/api';
import { ConfiguracaoOngService, formatarWhatsapp } from '@app/core/config/configuracao-ong.service';
import { mensagemErro } from '@app/core/http/error.interceptor';
import { LoadingComponent, MascaraTelefoneDirective, telefoneValidator } from '@app/shared/components';

/**
 * Converte o WhatsApp digitado no formato gravado pela API (só dígitos, com DDI). Sem "+" e com
 * 10–11 dígitos = número brasileiro sem DDI → acrescenta 55. Vazio → null (item some do site).
 */
function normalizarWhatsapp(valor: string): string | null {
  const texto = valor.trim();
  if (!texto) {
    return null;
  }
  const digitos = texto.replace(/\D/g, '');
  return !texto.startsWith('+') && digitos.length <= 11 ? `55${digitos}` : digitos;
}

/** Texto aparado; vazio vira null (o backend faz o mesmo, aqui só evita mandar espaço). */
function textoOuNulo(valor: string): string | null {
  const texto = valor.trim();
  return texto ? texto : null;
}

/**
 * Configurações da ONG (design do Figma "Configurações · Identidade"; exclusivo de Admin —
 * `adminGuard` na rota; o backend também revalida o perfil no banco): nome e contato da ONG num
 * cartão `.formulario__cartao` e a barra fixa de salvar com o estado das alterações. O PUT da API
 * substitui a configuração inteira, então os campos que esta tela ainda não edita (espécies,
 * regras de adoção, módulos...) são reenviados **como vieram** do GET. Ao salvar, o site passa a
 * usar os dados novos na hora (`ConfiguracaoOngService.aplicar`), sem recarregar.
 */
@Component({
  selector: 'app-configuracoes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    LoadingComponent,
    MascaraTelefoneDirective,
  ],
  templateUrl: './configuracoes.component.html',
  styleUrl: './configuracoes.component.scss',
})
export class ConfiguracoesComponent {
  private fb = inject(FormBuilder);
  private api = inject(ConfiguracaoService);
  private configuracaoOng = inject(ConfiguracaoOngService);

  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly erroCarregar = signal<string | null>(null);
  readonly erroSalvar = signal<string | null>(null);
  /** Faixa verde "Configurações salvas." — some na próxima alteração. */
  readonly salvo = signal(false);
  /** Já houve uma tentativa de salvar com erro — liga o resumo "Confira os N campos". */
  private readonly tentouSalvar = signal(false);

  /** Configuração como veio da API — base dos campos que esta tela não edita. */
  private readonly configuracaoAtual = signal<ConfiguracaoOngRespostaDto | null>(null);

  readonly form = this.fb.nonNullable.group({
    nomeOng: ['', [Validators.required, Validators.maxLength(150)]],
    whatsapp: ['', [telefoneValidator]],
    instagram: ['', [Validators.pattern(/^@?[A-Za-z0-9._]{1,30}$/)]],
    emailContato: ['', [Validators.email, Validators.maxLength(255)]],
    endereco: ['', [Validators.maxLength(255)]],
    horarioAtendimento: ['', [Validators.maxLength(150)]],
    mensagemWhatsapp: ['', [Validators.maxLength(500)]],
    textoContato: ['', [Validators.maxLength(1000)]],
  });

  readonly identidade = this.form.controls;

  constructor() {
    this.carregar();

    // Qualquer alteração tira a faixa verde; o resumo de erros some quando tudo fica válido.
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.salvo.set(false);
      if (this.form.valid) {
        this.tentouSalvar.set(false);
      }
    });
  }

  /** Há alterações ainda não salvas (liga o Salvar). */
  pendente(): boolean {
    return this.form.dirty;
  }

  /** Texto da barra de salvar. */
  textoEstado(): string {
    if (this.salvando()) {
      return 'Salvando...';
    }
    return this.pendente() ? 'Alterações não salvas' : 'Todas as alterações salvas';
  }

  /** "Confira os N campos destacados" — depois de tentar salvar com erro. */
  camposComErro(): number {
    return this.tentouSalvar() ? Object.values(this.form.controls).filter((c) => c.invalid).length : 0;
  }

  /** Mensagem do primeiro erro do campo — evita repetir um `@if` por validador no template. */
  erroDoCampo(controle: AbstractControl, obrigatorio = 'Campo obrigatório.'): string {
    const erros = controle.errors ?? {};
    if (erros['required']) {
      return obrigatorio;
    }
    if (erros['maxlength']) {
      return `Máximo de ${erros['maxlength'].requiredLength} caracteres.`;
    }
    if (erros['email']) {
      return 'Email inválido.';
    }
    if (erros['telefone']) {
      return 'Informe o número com DDD (ex.: (11) 99999-9999).';
    }
    if (erros['pattern']) {
      return 'Use só letras, números, ponto e sublinhado.';
    }
    return 'Valor inválido.';
  }

  salvar(): void {
    const base = this.configuracaoAtual();
    if (!base) {
      return;
    }
    this.erroSalvar.set(null);
    this.salvo.set(false);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.tentouSalvar.set(true);
      return;
    }

    const dto = this.montarDto(base);
    this.salvando.set(true);
    // Campos travados (em kraft) enquanto salva.
    this.form.disable({ emitEvent: false });

    this.api.configuracaoAtualizar({ configuracaoOngUpdateDto: dto }).subscribe({
      next: (r) => {
        this.salvando.set(false);
        this.form.enable({ emitEvent: false });
        if (r.dados) {
          this.configuracaoAtual.set(r.dados);
          this.preencher(r.dados);
          this.configuracaoOng.aplicar(r.dados);
        }
        this.salvo.set(true);
      },
      error: (err) => {
        this.salvando.set(false);
        this.form.enable({ emitEvent: false });
        this.erroSalvar.set(mensagemErro(err, 'Não foi possível salvar as configurações.'));
      },
    });
  }

  private carregar(): void {
    this.api
      .configuracaoObter()
      .pipe(
        map((r) => r.dados ?? null),
        catchError((err) => {
          this.erroCarregar.set(mensagemErro(err, 'Não foi possível carregar as configurações.'));
          return of(null);
        }),
      )
      .subscribe((configuracao) => {
        this.carregando.set(false);
        if (configuracao) {
          this.configuracaoAtual.set(configuracao);
          this.preencher(configuracao);
        }
      });
  }

  /** Preenche o formulário a partir da API e o deixa "limpo" (sem alterações pendentes). */
  private preencher(c: ConfiguracaoOngRespostaDto): void {
    this.form.setValue({
      nomeOng: c.nomeOng ?? '',
      whatsapp: formatarWhatsapp(c.whatsapp) ?? '',
      instagram: c.instagram ?? '', // o "@" é o prefixo fixo do campo
      emailContato: c.emailContato ?? '',
      endereco: c.endereco ?? '',
      horarioAtendimento: c.horarioAtendimento ?? '',
      mensagemWhatsapp: c.mensagemWhatsapp ?? '',
      textoContato: c.textoContato ?? '',
    });
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  /** Monta o PUT: campos desta tela a partir do form + o resto exatamente como veio da API. */
  private montarDto(base: ConfiguracaoOngRespostaDto): ConfiguracaoOngUpdateDto {
    const id = this.form.getRawValue();

    return {
      // --- Editados nesta tela ---
      nomeOng: id.nomeOng.trim(),
      whatsapp: normalizarWhatsapp(id.whatsapp),
      instagram: textoOuNulo(id.instagram.replace(/^@/, '')),
      emailContato: textoOuNulo(id.emailContato),
      endereco: textoOuNulo(id.endereco),
      horarioAtendimento: textoOuNulo(id.horarioAtendimento),
      mensagemWhatsapp: textoOuNulo(id.mensagemWhatsapp),
      textoContato: textoOuNulo(id.textoContato),

      // --- Ainda sem tela: reenviados como vieram (o PUT substitui a configuração inteira) ---
      imagemPadraoUrl: base.imagemPadraoUrl ?? null,
      especiesComPorte: base.especiesComPorte ?? [],
      exibirCastrado: base.exibirCastrado ?? true,
      exibirVermifugado: base.exibirVermifugado ?? true,
      multiplasCandidaturas: base.multiplasCandidaturas ?? true,
      recusarPendentesAoConcluir: base.recusarPendentesAoConcluir ?? true,
      statusAnimalDevolvido: base.statusAnimalDevolvido!,
      telefoneObrigatorio: base.telefoneObrigatorio ?? true,
      textoConsentimento: base.textoConsentimento ?? null,
      exibirWhatsappAnimal: base.exibirWhatsappAnimal ?? true,
      moduloVacinas: base.moduloVacinas ?? true,
      diasAlertaVacina: base.diasAlertaVacina ?? 30,
    };
  }
}
