import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';
import { StatusAnimal } from '@app/core/api';
import { ROTULO_STATUS_ANIMAL } from '@app/core/models';

/** Classe de cor (CSS) aplicada ao chip conforme o status. */
const CLASSE_POR_STATUS: Record<StatusAnimal, string> = {
  [StatusAnimal.Disponivel]: 'chip--sucesso',
  [StatusAnimal.Reservado]: 'chip--alerta',
  [StatusAnimal.EmTratamento]: 'chip--info',
  [StatusAnimal.Adotado]: 'chip--neutro',
};

/**
 * Badge de status de animal usando `mat-chip`.
 * Resolve cor e rótulo amigável a partir do status.
 * Uso: `<app-status-animal-badge [status]="animal.status" />`
 *
 * `[ponto]="true"`: variante do design do Figma (site público) — pílula com um ponto na cor do
 * status e o texto em tinta escura (passa 4,5:1 em todos os status; o texto colorido da variante
 * padrão não passa).
 */
@Component({
  selector: 'app-status-animal-badge',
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
  styleUrl: './status-animal-badge.component.scss',
})
export class StatusAnimalBadgeComponent {
  readonly status = input.required<StatusAnimal>();
  /** Pílula com ponto colorido e texto escuro (design do Figma). */
  readonly ponto = input(false);
  readonly classe = computed(() => CLASSE_POR_STATUS[this.status()]);
  readonly rotulo = computed(() => ROTULO_STATUS_ANIMAL[this.status()]);
}
