import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';
import { StatusAdocao } from '@app/core/api';
import { ROTULO_STATUS_ADOCAO } from '@app/core/models';

/** Classe de cor (CSS) aplicada ao chip conforme o status. */
const CLASSE_POR_STATUS: Record<StatusAdocao, string> = {
  [StatusAdocao.Pendente]: 'chip--alerta',
  [StatusAdocao.Aprovada]: 'chip--info',
  [StatusAdocao.Concluida]: 'chip--sucesso',
  [StatusAdocao.Recusada]: 'chip--perigo',
  [StatusAdocao.Cancelada]: 'chip--neutro',
};

/**
 * Badge de status de adoção usando `mat-chip`.
 * Resolve cor e rótulo amigável a partir do status.
 * Uso: `<app-status-adocao-badge [status]="adocao.status" />`
 *
 * `[ponto]="true"`: variante do design do Figma — pílula com um ponto na cor do status e o texto em
 * tinta escura (passa 4,5:1 em todos os status; o texto colorido da variante padrão não passa).
 */
@Component({
  selector: 'app-status-adocao-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatChipsModule],
  host: { '[class.status--ponto]': 'ponto()' },
  template: `
    <mat-chip-set>
      <mat-chip [disableRipple]="true" [class]="classe()">
        @if (ponto()) {
          <span class="status__ponto" aria-hidden="true"></span>
        }
        {{ rotulo() }}
      </mat-chip>
    </mat-chip-set>
  `,
  styleUrl: './status-adocao-badge.component.scss',
})
export class StatusAdocaoBadgeComponent {
  readonly status = input.required<StatusAdocao>();
  /** Pílula com ponto colorido e texto escuro (design do Figma). */
  readonly ponto = input(false);
  readonly classe = computed(() => CLASSE_POR_STATUS[this.status()]);
  readonly rotulo = computed(() => ROTULO_STATUS_ADOCAO[this.status()]);
}
