import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Clipboard } from '@angular/cdk/clipboard';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { map } from 'rxjs';
import {
  AdocaoRespostaDto,
  QuestionarioAdocaoRespostaDto,
  QuestionarioItemRespostaDto,
  QuestionarioService,
  SituacaoQuestionario,
  StatusAdocao,
  TipoPergunta,
} from '@app/core/api';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';
import { mensagemErro } from '@app/core/http/error.interceptor';
import { ROTULO_SITUACAO_QUESTIONARIO } from '@app/core/models';
import { ConfirmDialogComponent, ConfirmDialogData, LoadingComponent, SeloComponent } from '@app/shared/components';
import { RESPOSTA_NAO } from '@app/shared/components/pergunta-campo/pergunta-campo.component';
import { corSituacaoQuestionario } from './situacao-questionario.util';

/** Link recém-gerado: o token só volta da API no envio, então só existe até sair da tela. */
interface LinkGerado {
  url: string;
  expiraEm: string;
}

/**
 * Aba "Questionário" da ficha da candidatura: envia ao adotante o link das perguntas da adoção
 * (gerar link → abrir o WhatsApp com a mensagem pronta ou copiar), acompanha a situação do link
 * (aguardando, vencido, cancelado) e mostra as respostas quando chegam.
 *
 * O envio pelo WhatsApp é manual (wa.me, pelo celular/computador da equipe) — nada é enviado
 * automaticamente. O link carrega um token que o banco guarda só como hash: por isso ele aparece
 * uma vez só, logo depois de gerado; perdeu, gera outro (o anterior deixa de valer).
 */
@Component({
  selector: 'app-adocao-questionario',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule, LoadingComponent, SeloComponent],
  templateUrl: './adocao-questionario.component.html',
  styleUrl: './adocao-questionario.component.scss',
})
export class AdocaoQuestionarioComponent {
  private questionarioService = inject(QuestionarioService);
  private configuracao = inject(ConfiguracaoOngService);
  private clipboard = inject(Clipboard);
  private dialog = inject(MatDialog);
  private snackbar = inject(MatSnackBar);

  /** Candidatura da ficha. */
  readonly adocao = input.required<AdocaoRespostaDto>();
  /** Avisa a ficha quando a situação muda (selo da aba e da lista). */
  readonly situacaoAlterada = output<SituacaoQuestionario>();

  readonly rotuloSituacao = ROTULO_SITUACAO_QUESTIONARIO;
  readonly Situacao = SituacaoQuestionario;

  readonly questionario = signal<QuestionarioAdocaoRespostaDto | null>(null);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);
  readonly processando = signal(false);
  readonly linkGerado = signal<LinkGerado | null>(null);

  readonly situacao = computed(() => this.questionario()?.situacao ?? SituacaoQuestionario.NaoEnviado);
  readonly corSituacao = computed(() => corSituacaoQuestionario(this.situacao()));

  /** O backend só envia para candidatura em andamento (Pendente/Aprovada). */
  readonly podeEnviar = computed(() => {
    const status = this.adocao().status;
    return status === StatusAdocao.Pendente || status === StatusAdocao.Aprovada;
  });

  /** Mensagem pronta para o WhatsApp, com o link e o prazo. */
  readonly mensagem = computed(() => {
    const link = this.linkGerado();
    if (!link) {
      return '';
    }
    const a = this.adocao();
    const nome = a.nomeAdotante?.trim().split(/\s+/)[0];
    const saudacao = nome ? `Olá, ${nome}!` : 'Olá!';
    const expira = new Date(link.expiraEm);
    const prazo = `${String(expira.getDate()).padStart(2, '0')}/${String(expira.getMonth() + 1).padStart(2, '0')}`;
    return (
      `${saudacao} Aqui é a ${this.configuracao.nomeOng()}, sobre a sua candidatura para adotar ` +
      `${a.nomeAnimal ?? 'um dos nossos animais'}. Para seguirmos, responda estas perguntas: ` +
      `${link.url} (válido até ${prazo}).`
    );
  });

  /** wa.me com a mensagem — `null` sem telefone válido (aí só dá para copiar). Sem DDI, assume 55. */
  readonly linkWhatsapp = computed(() => {
    const digitos = (this.adocao().telefoneAdotante ?? '').replace(/\D/g, '');
    if (digitos.length < 10 || !this.linkGerado()) {
      return null;
    }
    const numero = digitos.length <= 11 ? `55${digitos}` : digitos;
    return `https://wa.me/${numero}?text=${encodeURIComponent(this.mensagem())}`;
  });

  /** Só o id dispara a busca — a ficha troca o objeto da candidatura ao atualizar o selo da aba. */
  private readonly adocaoId = computed(() => this.adocao().id!);

  constructor() {
    effect(() => this.carregar(this.adocaoId()));
  }

  carregar(adocaoId: number): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.questionarioService
      .questionarioObterPorAdocao({ adocaoId })
      .pipe(map((r) => r.dados ?? null))
      .subscribe({
        next: (q) => {
          this.questionario.set(q);
          this.carregando.set(false);
        },
        error: (err) => {
          this.erro.set(mensagemErro(err, 'Não foi possível carregar o questionário.'));
          this.carregando.set(false);
        },
      });
  }

  /** Gera o link (ou um novo, confirmando antes se ainda há um valendo). */
  gerarLink(): void {
    if (this.situacao() !== SituacaoQuestionario.Enviado) {
      this.enviar();
      return;
    }
    const data: ConfirmDialogData = {
      titulo: 'Gerar novo link',
      pergunta: 'Gerar um novo link do questionário?',
      mensagem: 'O link enviado antes deixa de funcionar. Mande o novo para o adotante.',
      textoConfirmar: 'Gerar novo link',
    };
    this.dialog
      .open(ConfirmDialogComponent, { data })
      .afterClosed()
      .subscribe((ok) => ok && this.enviar());
  }

  cancelarLink(): void {
    const data: ConfirmDialogData = {
      titulo: 'Cancelar link',
      pergunta: 'Cancelar o link do questionário?',
      mensagem: 'O adotante não vai mais conseguir responder por ele. Dá para gerar outro depois.',
      textoConfirmar: 'Cancelar link',
      textoCancelar: 'Voltar',
      perigoso: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) {
          return;
        }
        this.processando.set(true);
        this.questionarioService.questionarioCancelar({ adocaoId: this.adocao().id! }).subscribe({
          next: () => {
            this.processando.set(false);
            this.linkGerado.set(null);
            this.snackbar.open('Link cancelado.', 'Fechar', { duration: 4000 });
            this.situacaoAlterada.emit(SituacaoQuestionario.Cancelado);
            this.carregar(this.adocao().id!);
          },
          error: (err) => {
            this.processando.set(false);
            this.snackbar.open(mensagemErro(err, 'Não foi possível cancelar o link.'), 'Fechar', { duration: 5000 });
          },
        });
      });
  }

  copiarMensagem(): void {
    this.copiar(this.mensagem(), 'Mensagem copiada.');
  }

  copiarLink(): void {
    this.copiar(this.linkGerado()?.url ?? '', 'Link copiado.');
  }

  /** Texto da resposta para leitura ("Não" com acento, múltipla escolha em lista, número com vírgula). */
  resposta(item: QuestionarioItemRespostaDto): string | null {
    if (item.tipo === TipoPergunta.MultiplaEscolha) {
      return item.respostaOpcoes?.length ? item.respostaOpcoes.join(', ') : null;
    }
    if (!item.resposta) {
      return null;
    }
    if (item.tipo === TipoPergunta.SimNao) {
      return item.resposta === RESPOSTA_NAO ? 'Não' : item.resposta;
    }
    if (item.tipo === TipoPergunta.Numero) {
      return item.resposta.replace('.', ',');
    }
    return item.resposta;
  }

  private enviar(): void {
    this.processando.set(true);
    this.questionarioService
      .questionarioEnviar({ adocaoId: this.adocao().id! })
      .pipe(map((r) => r.dados))
      .subscribe({
        next: (enviado) => {
          this.processando.set(false);
          if (!enviado?.token) {
            return;
          }
          this.linkGerado.set({
            url: `${window.location.origin}/questionario/${enviado.token}`,
            expiraEm: enviado.expiraEm!,
          });
          this.situacaoAlterada.emit(SituacaoQuestionario.Enviado);
          this.carregar(this.adocao().id!);
        },
        error: (err) => {
          this.processando.set(false);
          this.snackbar.open(mensagemErro(err, 'Não foi possível gerar o link.'), 'Fechar', { duration: 6000 });
        },
      });
  }

  private copiar(texto: string, aviso: string): void {
    const ok = !!texto && this.clipboard.copy(texto);
    this.snackbar.open(ok ? aviso : 'Não foi possível copiar. Selecione o texto e copie à mão.', 'Fechar', {
      duration: 4000,
    });
  }
}
