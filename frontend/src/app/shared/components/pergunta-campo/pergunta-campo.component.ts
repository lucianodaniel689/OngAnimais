import { ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, effect, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { AbstractControl, FormControl, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { QuestionarioResponderItemDto, TipoPergunta } from '@app/core/api';

/** O que o campo precisa saber da pergunta — serve para a pergunta cadastrada, a enviada e a
 *  pré-visualização do formulário do painel. */
export interface PerguntaCampo {
  enunciado?: string | null;
  ajuda?: string | null;
  tipo?: TipoPergunta | null;
  opcoes?: string[] | null;
  obrigatoria?: boolean | null;
}

/** Valor do controle: texto (todos os tipos menos múltipla escolha) ou lista de opções marcadas. */
export type ValorPergunta = string | string[] | null;

/** Limites espelhados do backend (`QuestionarioModulo`). */
export const MAXIMO_TEXTO_CURTO = 200;
export const MAXIMO_TEXTO_LONGO = 2000;

/** Valores gravados no Sim/Não (sem acento, como no backend). */
export const RESPOSTA_SIM = 'Sim';
export const RESPOSTA_NAO = 'Nao';

/**
 * Cria o `FormControl` de uma pergunta, com as validações equivalentes às do backend
 * (obrigatória, tamanho, número). Múltipla escolha começa com lista vazia.
 */
export function controlePergunta(pergunta: PerguntaCampo): FormControl<ValorPergunta> {
  const validadores = [];
  if (pergunta.obrigatoria) {
    validadores.push(pergunta.tipo === TipoPergunta.MultiplaEscolha ? listaNaoVazia : Validators.required);
  }
  if (pergunta.tipo === TipoPergunta.TextoCurto) {
    validadores.push(Validators.maxLength(MAXIMO_TEXTO_CURTO));
  } else if (pergunta.tipo === TipoPergunta.TextoLongo) {
    validadores.push(Validators.maxLength(MAXIMO_TEXTO_LONGO));
  } else if (pergunta.tipo === TipoPergunta.Numero) {
    validadores.push(numeroValido);
  }
  const inicial: ValorPergunta = pergunta.tipo === TipoPergunta.MultiplaEscolha ? [] : null;
  return new FormControl<ValorPergunta>(inicial, validadores);
}

/** Converte o valor do controle no item que a API espera em `POST /api/questionario/responder`. */
export function respostaDaPergunta(itemId: number, valor: ValorPergunta): QuestionarioResponderItemDto {
  if (Array.isArray(valor)) {
    return { itemId, valores: valor };
  }
  const texto = valor?.toString().trim();
  return { itemId, valor: texto ? texto : null };
}

/** Obrigatória em múltipla escolha: ao menos uma opção marcada. */
function listaNaoVazia(controle: AbstractControl): ValidationErrors | null {
  const valor = controle.value as ValorPergunta;
  return Array.isArray(valor) && valor.length > 0 ? null : { required: true };
}

/** Número com vírgula ou ponto decimal (o backend aceita os dois). Vazio fica com o `required`. */
function numeroValido(controle: AbstractControl): ValidationErrors | null {
  const texto = (controle.value as string | null)?.toString().trim();
  if (!texto) {
    return null;
  }
  return /^[+-]?\d+([.,]\d+)?$/.test(texto) && texto.length <= 20 ? null : { numero: true };
}

/**
 * Uma pergunta do questionário de adoção, desenhada conforme o tipo — texto curto/longo e número
 * em `.campo`, Sim/Não em caixas (`.opcoes-caixa`), escolha única em rádios e múltipla escolha em
 * caixas de marcar, com o rótulo acima, o texto de ajuda e o erro.
 *
 * Usado na página pública do questionário e na pré-visualização do cadastro de perguntas.
 * O controle vem de fora (`controlePergunta`), assim quem usa monta o `FormGroup` e envia.
 *
 * Uso: `<app-pergunta-campo [pergunta]="p" [controle]="controles[i]" [numero]="i + 1" idBase="q-1" />`
 */
@Component({
  selector: 'app-pergunta-campo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    MatCheckboxModule,
  ],
  templateUrl: './pergunta-campo.component.html',
  styleUrl: './pergunta-campo.component.scss',
})
export class PerguntaCampoComponent {
  /** A pergunta a desenhar. */
  readonly pergunta = input.required<PerguntaCampo>();
  /** Controle do valor — crie com `controlePergunta(pergunta)`. */
  readonly controle = input.required<FormControl<ValorPergunta>>();
  /** Número exibido antes do enunciado ("1."). Sem ele, só o enunciado. */
  readonly numero = input<number | null>(null);
  /** Prefixo único dos ids do campo (ligação rótulo ↔ campo e ajuda ↔ campo). */
  readonly idBase = input.required<string>();

  readonly tipos = TipoPergunta;
  readonly sim = RESPOSTA_SIM;
  readonly nao = RESPOSTA_NAO;
  readonly maximoCurto = MAXIMO_TEXTO_CURTO;
  readonly maximoLongo = MAXIMO_TEXTO_LONGO;

  readonly idCampo = computed(() => `${this.idBase()}-campo`);
  readonly idAjuda = computed(() => `${this.idBase()}-ajuda`);
  readonly idErro = computed(() => `${this.idBase()}-erro`);
  readonly opcoes = computed(() => this.pergunta().opcoes ?? []);

  constructor() {
    // OnPush: quando o formulário de fora muda o estado do controle (ex.: `markAllAsTouched` ao
    // tentar enviar), o campo precisa se redesenhar para mostrar o erro.
    const cdr = inject(ChangeDetectorRef);
    effect((aoLimpar) => {
      const inscricao = this.controle().events.subscribe(() => cdr.markForCheck());
      aoLimpar(() => inscricao.unsubscribe());
    });
  }
  /** Rádio/caixas de marcar usam `fieldset` + `legend` (o rótulo é do grupo, não de um campo). */
  readonly ehGrupo = computed(() => {
    const tipo = this.pergunta().tipo;
    return (
      tipo === TipoPergunta.SimNao ||
      tipo === TipoPergunta.EscolhaUnica ||
      tipo === TipoPergunta.MultiplaEscolha
    );
  });

  /** Erro de um grupo (rádio/caixas): aparece depois que a pessoa tentou enviar ou mexeu. */
  erroGrupo(): string | null {
    const c = this.controle();
    if (!c.invalid || !c.touched) {
      return null;
    }
    return this.pergunta().tipo === TipoPergunta.MultiplaEscolha
      ? 'Marque ao menos uma opção.'
      : 'Escolha uma opção.';
  }

  /** Está marcada a opção na múltipla escolha? */
  marcada(opcao: string): boolean {
    const valor = this.controle().value;
    return Array.isArray(valor) && valor.includes(opcao);
  }

  /** Marca/desmarca uma opção da múltipla escolha, mantendo a ordem das opções. */
  alternar(opcao: string, marcar: boolean): void {
    const c = this.controle();
    const atuais = new Set(Array.isArray(c.value) ? c.value : []);
    if (marcar) {
      atuais.add(opcao);
    } else {
      atuais.delete(opcao);
    }
    c.setValue(this.opcoes().filter((o) => atuais.has(o)));
    c.markAsTouched();
    c.markAsDirty();
  }
}
