import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Meta } from '@angular/platform-browser';
import { FormArray, FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { map } from 'rxjs';
import { QuestionarioPublicoDto, QuestionarioService } from '@app/core/api';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';
import { mensagemErro } from '@app/core/http/error.interceptor';
import { LoadingComponent } from '@app/shared/components';
import { FOTO_SEM_IMAGEM, FotoResponsivaDirective } from '@app/shared/components/foto-responsiva/foto-responsiva.directive';
import {
  PerguntaCampoComponent,
  ValorPergunta,
  controlePergunta,
  respostaDaPergunta,
} from '@app/shared/components/pergunta-campo/pergunta-campo.component';

/**
 * Página pública do questionário de adoção (`/questionario/:token`): o adotante abre o link
 * que a ONG mandou pelo WhatsApp, responde as perguntas e envia — sem login.
 *
 * O token vai no **corpo** das chamadas (`POST /api/questionario/abrir|responder`), nunca na
 * URL da API (que vai para a telemetria). A página não é indexada (`noindex` aqui e
 * `X-Robots-Tag` no Caddy): cada link é pessoal.
 */
@Component({
  selector: 'app-questionario',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    LoadingComponent,
    FotoResponsivaDirective,
    PerguntaCampoComponent,
  ],
  templateUrl: './questionario.component.html',
  styleUrl: './questionario.component.scss',
})
export class QuestionarioComponent {
  private questionarioService = inject(QuestionarioService);
  private configuracao = inject(ConfiguracaoOngService);

  /** Token do link, vindo da rota (`withComponentInputBinding`). */
  readonly token = input<string>();

  readonly fotoPadrao = FOTO_SEM_IMAGEM;
  readonly nomeOng = this.configuracao.nomeOng;

  readonly questionario = signal<QuestionarioPublicoDto | null>(null);
  readonly carregando = signal(true);
  /** Erro ao abrir: link inválido, vencido, cancelado ou já respondido (mensagem do backend). */
  readonly erroAbrir = signal<string | null>(null);
  /** Erro ao enviar (o formulário continua na tela). */
  readonly erroEnviar = signal<string | null>(null);
  readonly enviando = signal(false);
  readonly enviado = signal(false);
  readonly tentouEnviar = signal(false);

  /** Um controle por pergunta, na ordem. */
  readonly respostas = new FormArray<FormControl<ValorPergunta>>([]);
  /** Muda a cada validação — recalcula o resumo de erros (o `FormArray` não é signal). */
  private readonly versao = signal(0);

  readonly camposComErro = computed(() => {
    this.versao();
    return this.tentouEnviar() ? this.respostas.controls.filter((c) => c.invalid).length : 0;
  });

  /** WhatsApp da ONG para quem teve problema com o link (`null` se a ONG não informou). */
  readonly linkWhatsappOng = computed(() =>
    this.configuracao.linkWhatsapp('Olá! Recebi o link do questionário de adoção, mas não consegui responder.'),
  );

  constructor() {
    // Link pessoal: fora dos buscadores.
    const meta = inject(Meta);
    meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    inject(DestroyRef).onDestroy(() => meta.removeTag("name='robots'"));

    this.respostas.statusChanges.subscribe(() => this.versao.update((v) => v + 1));

    effect(() => this.abrir(this.token() ?? ''));
  }

  enviar(): void {
    const q = this.questionario();
    const token = this.token();
    if (!q || !token || this.enviando()) {
      return;
    }
    this.erroEnviar.set(null);
    if (this.respostas.invalid) {
      this.tentouEnviar.set(true);
      this.respostas.markAllAsTouched();
      this.versao.update((v) => v + 1);
      // Leva a pessoa ao primeiro campo com problema.
      setTimeout(() => {
        const campo = document.querySelector<HTMLElement>(
          '.questionario__perguntas .pergunta-campo--erro, .questionario__perguntas .mat-form-field-invalid',
        );
        campo?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        campo?.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true });
      });
      return;
    }

    const perguntas = q.perguntas ?? [];
    this.enviando.set(true);
    this.respostas.disable();
    this.questionarioService
      .questionarioResponder({
        questionarioResponderDto: {
          token,
          respostas: perguntas.map((p, i) => respostaDaPergunta(p.id!, this.respostas.at(i).value)),
        },
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.enviado.set(true);
          window.scrollTo({ top: 0 });
        },
        error: (err) => {
          this.enviando.set(false);
          this.respostas.enable();
          this.erroEnviar.set(mensagemErro(err, 'Não foi possível enviar as respostas. Tente de novo.'));
        },
      });
  }

  private abrir(token: string): void {
    this.carregando.set(true);
    this.erroAbrir.set(null);
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) {
      this.carregando.set(false);
      this.erroAbrir.set('Link inválido. Confira se ele foi copiado inteiro.');
      return;
    }
    this.questionarioService
      .questionarioAbrir({ questionarioTokenDto: { token } })
      .pipe(map((r) => r.dados ?? null))
      .subscribe({
        next: (q) => {
          this.respostas.clear({ emitEvent: false });
          for (const p of q?.perguntas ?? []) {
            this.respostas.push(controlePergunta(p), { emitEvent: false });
          }
          this.questionario.set(q);
          this.carregando.set(false);
        },
        error: (err) => {
          this.erroAbrir.set(mensagemErro(err, 'Não foi possível abrir o questionário agora. Tente mais tarde.'));
          this.carregando.set(false);
        },
      });
  }
}
