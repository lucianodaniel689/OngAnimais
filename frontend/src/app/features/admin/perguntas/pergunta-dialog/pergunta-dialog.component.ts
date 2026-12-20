import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { map } from 'rxjs';
import { PerguntaAdocaoRespostaDto, PerguntaService, TipoPergunta } from '@app/core/api';
import { ROTULO_TIPO_PERGUNTA, TIPOS_PERGUNTA, TIPOS_PERGUNTA_COM_OPCOES } from '@app/core/models';
import { mensagemErro } from '@app/core/http/error.interceptor';
import {
  PerguntaCampo,
  PerguntaCampoComponent,
  controlePergunta,
} from '@app/shared/components/pergunta-campo/pergunta-campo.component';

/** Dados de entrada: a pergunta a editar, ou nada para cadastrar uma nova. */
export interface PerguntaDialogData {
  pergunta?: PerguntaAdocaoRespostaDto;
}

/** Limites espelhados do backend (`PerguntaModulo`). */
const MINIMO_OPCOES = 2;
const MAXIMO_OPCOES = 20;
const MAXIMO_OPCAO = 150;

/**
 * Diálogo de cadastrar/editar uma pergunta do questionário de adoção, no padrão `.dialogo`:
 * enunciado, ajuda, tipo, opções (só nos tipos de escolha), obrigatória e — na edição — ativa,
 * com a pré-visualização de como o adotante vai ver a pergunta. Salva sozinho (assim um erro
 * do servidor aparece aqui, sem perder o que foi digitado) e fecha com a pergunta salva.
 */
@Component({
  selector: 'app-pergunta-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatRadioModule,
    MatSelectModule,
    PerguntaCampoComponent,
  ],
  templateUrl: './pergunta-dialog.component.html',
  styleUrl: './pergunta-dialog.component.scss',
})
export class PerguntaDialogComponent {
  private fb = inject(FormBuilder);
  private perguntaService = inject(PerguntaService);
  readonly dialogRef = inject(MatDialogRef<PerguntaDialogComponent, PerguntaAdocaoRespostaDto>);
  readonly data = inject<PerguntaDialogData>(MAT_DIALOG_DATA, { optional: true }) ?? {};

  readonly edicao = !!this.data.pergunta;
  readonly tipos = TIPOS_PERGUNTA;
  readonly rotuloTipo = ROTULO_TIPO_PERGUNTA;
  readonly maximoOpcoes = MAXIMO_OPCOES;

  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);

  readonly opcoes = this.fb.nonNullable.array<FormControl<string>>(
    (this.data.pergunta?.opcoes ?? []).map((o) => this.novaOpcao(o)),
  );

  readonly form = this.fb.nonNullable.group(
    {
      enunciado: [this.data.pergunta?.enunciado ?? '', [Validators.required, Validators.maxLength(300), naoSoEspacos]],
      ajuda: [this.data.pergunta?.ajuda ?? '', [Validators.maxLength(500)]],
      tipo: this.fb.control<TipoPergunta | null>(this.data.pergunta?.tipo ?? null, Validators.required),
      opcoes: this.opcoes,
      obrigatoria: [this.data.pergunta?.obrigatoria ?? true],
      ativa: [this.data.pergunta?.ativa ?? true],
    },
    { validators: [opcoesValidas] },
  );

  private readonly valor = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });

  readonly tipoAtual = computed(() => this.valor().tipo);
  readonly temOpcoes = computed(() => {
    const tipo = this.tipoAtual();
    return !!tipo && TIPOS_PERGUNTA_COM_OPCOES.includes(tipo);
  });

  /** Pergunta como o adotante vai ver (atualiza enquanto digita). */
  readonly previa = computed<PerguntaCampo>(() => {
    const v = this.valor();
    return {
      enunciado: v.enunciado.trim(),
      ajuda: v.ajuda.trim() || null,
      tipo: v.tipo,
      opcoes: v.opcoes.map((o) => o.trim()).filter((o) => o),
      obrigatoria: v.obrigatoria,
    };
  });

  /** Controle da prévia — recriado quando o tipo muda (texto ↔ lista de opções). */
  readonly controlePrevia = computed(() => controlePergunta({ tipo: this.tipoAtual() }));

  /** Depois da primeira tentativa de salvar, o problema nas opções aparece (e some) ao vivo. */
  private readonly tentouSalvar = signal(false);
  readonly erroOpcoes = computed(() => {
    this.valor();
    return this.tentouSalvar() && this.form.hasError('opcoes') ? (this.form.getError('opcoes') as string) : null;
  });

  constructor() {
    // Moldura do padrão `.dialogo` (`styles/_padroes.scss`).
    this.dialogRef.addPanelClass(['dialogo-painel', 'dialogo-painel--largo']);

    // Ao escolher um tipo de escolha sem opções, já abre duas linhas para preencher.
    this.form.controls.tipo.valueChanges.subscribe((tipo) => {
      if (tipo && TIPOS_PERGUNTA_COM_OPCOES.includes(tipo)) {
        while (this.opcoes.length < MINIMO_OPCOES) {
          this.opcoes.push(this.novaOpcao());
        }
      }
    });
  }

  adicionarOpcao(): void {
    if (this.opcoes.length >= MAXIMO_OPCOES) {
      return;
    }
    this.opcoes.push(this.novaOpcao());
    // Foco na opção nova (o campo é criado na próxima renderização).
    const indice = this.opcoes.length - 1;
    setTimeout(() => document.getElementById(`pergunta-opcao-${indice}`)?.focus());
  }

  removerOpcao(indice: number): void {
    this.opcoes.removeAt(indice);
  }

  salvar(): void {
    this.erro.set(null);
    this.form.markAllAsTouched();
    this.tentouSalvar.set(true);
    if (this.form.invalid) {
      return;
    }

    const v = this.form.getRawValue();
    const base = {
      enunciado: v.enunciado.trim(),
      ajuda: v.ajuda.trim() || null,
      tipo: v.tipo!,
      opcoes: this.temOpcoes() ? v.opcoes.map((o) => o.trim()).filter((o) => o) : [],
      obrigatoria: v.obrigatoria,
    };

    const requisicao = this.data.pergunta
      ? this.perguntaService.perguntaAtualizar({
          id: this.data.pergunta.id!,
          perguntaAdocaoUpdateDto: { ...base, ativa: v.ativa },
        })
      : this.perguntaService.perguntaCriar({ perguntaAdocaoCreateDto: base });

    this.salvando.set(true);
    this.form.disable();
    this.dialogRef.disableClose = true;

    requisicao.subscribe({
      next: (r) => this.dialogRef.close(r.dados ?? undefined),
      error: (err) => {
        this.salvando.set(false);
        this.form.enable();
        this.dialogRef.disableClose = false;
        this.erro.set(mensagemErro(err, 'Não foi possível salvar a pergunta.'));
      },
    });
  }

  private novaOpcao(valor = ''): FormControl<string> {
    return this.fb.nonNullable.control(valor, [Validators.maxLength(MAXIMO_OPCAO)]);
  }
}

/** Recusa enunciado só com espaços (o `required` aceitaria). */
function naoSoEspacos(controle: AbstractControl): ValidationErrors | null {
  const texto = (controle.value as string | null) ?? '';
  return texto.length > 0 && !texto.trim() ? { required: true } : null;
}

/** Tipos de escolha: de 2 a 20 opções diferentes, sem contar as vazias (regra do backend). */
function opcoesValidas(grupo: AbstractControl): ValidationErrors | null {
  const tipo = grupo.get('tipo')?.value as TipoPergunta | null;
  if (!tipo || !TIPOS_PERGUNTA_COM_OPCOES.includes(tipo)) {
    return null;
  }
  const preenchidas = ((grupo.get('opcoes')?.value as string[]) ?? []).map((o) => o.trim()).filter((o) => o);
  const diferentes = new Set(preenchidas.map((o) => o.toLowerCase()));
  if (diferentes.size !== preenchidas.length) {
    return { opcoes: 'Há opções repetidas.' };
  }
  if (preenchidas.length < MINIMO_OPCOES) {
    return { opcoes: `Preencha pelo menos ${MINIMO_OPCOES} opções.` };
  }
  return null;
}
