import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AdocaoService, AnimalRespostaDto, AnimalService } from '@app/core/api';
import { ROTULO_ESPECIE } from '@app/core/models';
import { mensagemErro } from '@app/core/http/error.interceptor';
import {
  LoadingComponent,
  MascaraTelefoneDirective,
  telefoneValidator,
} from '@app/shared/components';

/**
 * Formulário para o funcionário registrar manualmente uma candidatura de adoção (contato recebido
 * por telefone, WhatsApp ou pessoalmente) — padrão `.formulario__*` (modelo "Cadastrar animal"):
 * seções Animal / Quem quer adotar / Mensagem, resumo "Confira os N campos destacados" e campos
 * travados enquanto registra.
 */
@Component({
  selector: 'app-adocao-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    LoadingComponent,
    MascaraTelefoneDirective,
  ],
  templateUrl: './adocao-form.component.html',
  styleUrl: './adocao-form.component.scss',
})
export class AdocaoFormComponent {
  private fb = inject(FormBuilder);
  private adocaoService = inject(AdocaoService);
  private animalService = inject(AnimalService);
  private router = inject(Router);
  private snackbar = inject(MatSnackBar);

  /**
   * Query params vindos da ficha do animal (`?animalId=` pré-seleciona o animal;
   * `?origem=ficha` faz salvar/cancelar voltarem para a ficha, aba Candidaturas).
   */
  readonly animalId = input<string>();
  readonly origem = input<string>();

  private readonly voltaParaFicha = computed(
    () => this.origem() === 'ficha' && !!this.animalId(),
  );
  /** Destino do "Voltar"/"Cancelar" — ficha do animal ou lista de adoções. */
  readonly linkVoltar = computed(() =>
    this.voltaParaFicha() ? `/admin/animais/${Number(this.animalId())}` : '/admin/adocoes',
  );
  readonly queryParamsVoltar = computed(() =>
    this.voltaParaFicha() ? { aba: 'candidaturas' } : null,
  );

  readonly animaisDisponiveis = signal<AnimalRespostaDto[]>([]);
  readonly carregandoOpcoes = signal(true);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  /** Já houve uma tentativa de enviar com erro — liga o resumo "Confira os N campos destacados". */
  private readonly tentouEnviar = signal(false);

  /** Texto do link de volta: a ficha do animal (quando veio de lá) ou a lista de adoções. */
  readonly rotuloVoltar = computed(() => {
    if (!this.voltaParaFicha()) {
      return 'Solicitações de adoção';
    }
    const animal = this.animaisDisponiveis().find((a) => a.id === Number(this.animalId()));
    return animal?.nome ? `Ficha de ${animal.nome}` : 'Ficha do animal';
  });

  readonly form = this.fb.nonNullable.group({
    animalId: [null as number | null, Validators.required],
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    telefone: ['', [Validators.required, Validators.maxLength(20), telefoneValidator]],
    // Só espaços não conta como endereço (o `[Required]` do backend também recusa).
    endereco: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(255)]],
    observacoes: [''],
  });

  constructor() {
    this.carregarOpcoes();

    effect(() => {
      const animalId = this.animalId();
      if (animalId) {
        this.form.controls.animalId.setValue(Number(animalId));
      }
    });
  }

  /** Espécie com acento para a opção do select ("Amora · Gato"). */
  rotuloEspecie(animal: AnimalRespostaDto): string {
    return animal.especie ? ROTULO_ESPECIE[animal.especie] : '';
  }

  /** Quantos campos estão inválidos depois de uma tentativa de envio (resumo do topo). */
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
    this.carregando.set(true);
    this.erro.set(null);
    this.form.disable();

    this.adocaoService
      .adocaoCriar({
        adocaoCreateDto: {
          animalId: v.animalId!,
          nomeAdotante: v.nome.trim(),
          emailAdotante: v.email.trim(),
          telefoneAdotante: v.telefone,
          enderecoAdotante: v.endereco.trim(),
          observacoes: v.observacoes.trim() || undefined,
        },
      })
      .subscribe({
        next: () => {
          this.carregando.set(false);
          this.snackbar.open(`Candidatura de ${v.nome} registrada.`, 'Fechar', {
            duration: 4000,
          });
          if (this.voltaParaFicha()) {
            this.router.navigate(['/admin/animais', Number(this.animalId())], {
              queryParams: { aba: 'candidaturas' },
            });
          } else {
            this.router.navigateByUrl('/admin/adocoes');
          }
        },
        error: (err) => {
          this.carregando.set(false);
          this.form.enable();
          this.erro.set(mensagemErro(err, 'Não foi possível registrar a candidatura.'));
        },
      });
  }

  private carregarOpcoes(): void {
    this.carregandoOpcoes.set(true);
    this.animalService
      .animalListarDisponiveis()
      .pipe(
        map((r) => r.dados ?? []),
        catchError(() => of([] as AnimalRespostaDto[])),
      )
      .subscribe((animais) => {
        this.animaisDisponiveis.set(animais);
        this.carregandoOpcoes.set(false);
      });
  }
}
