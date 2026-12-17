import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** Linha de detalhe (ícone + texto) exibida em lista abaixo da mensagem do `ConfirmDialogComponent`. */
export interface ConfirmDialogItem {
  /** Nome do ícone do Material (ex: `vaccines`). */
  icone: string;
  texto: string;
  /** Linha em negrito — o item mais grave da lista (ex.: o histórico de adoções perdido). */
  destaque?: boolean;
}

/** Dados exibidos pelo `ConfirmDialogComponent`. */
export interface ConfirmDialogData {
  titulo: string;
  /** Pergunta em destaque antes da mensagem (ex.: "Deseja excluir Amora?"). */
  pergunta?: string;
  mensagem: string;
  /**
   * Lista opcional de detalhes do que a ação afeta (ex: registros vinculados que serão
   * apagados junto). Aparece entre a mensagem e o rodapé.
   */
  itens?: ConfirmDialogItem[];
  /** Frase final em destaque, depois da lista (ex: "Essa ação não pode ser desfeita."). */
  rodape?: string;
  /** Rótulo do botão de confirmação (padrão: "Confirmar"). */
  textoConfirmar?: string;
  /** Rótulo do botão de cancelamento (padrão: "Cancelar"). */
  textoCancelar?: string;
  /**
   * Quando true (ex.: exclusões): ícone de alerta no topo, botão de confirmação na cor de perigo
   * e o rodapé em vermelho.
   */
  perigoso?: boolean;
}

/**
 * Diálogo genérico de confirmação para ações irreversíveis (ex: exclusão de um
 * cadastro), no padrão `.dialogo` (design do Figma "Excluir animal"). Retorna `true`/`false` via
 * `MatDialogRef.afterClosed()`.
 *
 * Com `itens`, mostra também a lista do que a ação afeta (ícone + texto) — usado na
 * exclusão de um animal que tem adoções, vacinas ou fotos vinculadas.
 *
 * Uso:
 * ```ts
 * const ref = this.dialog.open(ConfirmDialogComponent, {
 *   data: { titulo: 'Excluir animal', mensagem: '...', perigoso: true } satisfies ConfirmDialogData,
 * });
 * ref.afterClosed().subscribe((confirmado) => { ... });
 * ```
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="dialogo__topo">
      <h2 mat-dialog-title class="dialogo__titulo">{{ data.titulo }}</h2>
      <button type="button" class="dialogo__fechar" aria-label="Fechar" (click)="dialogRef.close(false)">
        <mat-icon aria-hidden="true">close</mat-icon>
      </button>
    </div>
    <mat-dialog-content class="dialogo__corpo">
      @if (data.perigoso) {
        <span class="dialogo__icone-alerta" aria-hidden="true"><mat-icon>warning</mat-icon></span>
      }
      @if (data.pergunta) {
        <div class="confirm-dialog__textos">
          <p class="dialogo__destaque">{{ data.pergunta }}</p>
          <p class="dialogo__texto-suave">{{ data.mensagem }}</p>
        </div>
      } @else {
        <p>{{ data.mensagem }}</p>
      }
      @if (data.itens?.length) {
        <ul class="dialogo__itens">
          @for (item of data.itens; track item.texto) {
            <li [class.dialogo__item--destaque]="item.destaque">
              <mat-icon aria-hidden="true">{{ item.icone }}</mat-icon>
              <span>{{ item.texto }}</span>
            </li>
          }
        </ul>
      }
      @if (data.rodape) {
        <p [class.dialogo__aviso-perigo]="data.perigoso">{{ data.rodape }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions class="dialogo__acoes">
      <button mat-stroked-button class="botao-neutro" type="button" (click)="dialogRef.close(false)">
        {{ data.textoCancelar ?? 'Cancelar' }}
      </button>
      <button
        mat-flat-button
        type="button"
        [class.botao-perigo]="data.perigoso"
        (click)="dialogRef.close(true)"
      >
        {{ data.textoConfirmar ?? 'Confirmar' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .confirm-dialog__textos {
      display: flex;
      flex-direction: column;
      gap: var(--esp-2);
    }
  `,
})
export class ConfirmDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  constructor() {
    // Moldura do padrão `.dialogo` (`styles/_padroes.scss`): 440px no desktop, quase tela cheia no celular.
    this.dialogRef.addPanelClass('dialogo-painel');
  }
}
