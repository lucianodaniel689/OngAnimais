import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  inject,
  signal,
} from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { AnimalRespostaDto } from '@app/core/api';
import { ConfiguracaoOngService } from '@app/core/config/configuracao-ong.service';
import { AnimalDetalheConteudoComponent } from '@app/features/animais/animal-detalhe-conteudo/animal-detalhe-conteudo.component';
import { LogoOngComponent } from '@app/shared/components/logo-ong/logo-ong.component';

/** Dados de entrada do `AnimalDetalheDialogComponent`. */
export interface AnimalDetalheDialogData {
  animalId: number;
}

/** Até essa largura a modal ocupa a tela inteira (design do Figma "Celular"). */
const MEDIA_CELULAR = '(max-width: 767.98px)';

/**
 * Abre a modal de detalhe do animal com o tamanho do design: tela inteira no celular, 900px
 * centralizada no desktop. Use sempre esta função (home e cards de `/adotar`) em vez de
 * `dialog.open` direto, para as duas aberturas ficarem iguais.
 */
export function abrirDetalheAnimal(dialog: MatDialog, animalId: number): void {
  const celular = window.matchMedia(MEDIA_CELULAR).matches;
  dialog.open(AnimalDetalheDialogComponent, {
    data: { animalId } satisfies AnimalDetalheDialogData,
    panelClass: 'detalhe-animal-painel',
    backdropClass: 'detalhe-animal-fundo',
    autoFocus: false,
    ...(celular
      ? { width: '100vw', maxWidth: '100vw', height: '100dvh', maxHeight: '100dvh' }
      : { width: '900px', maxWidth: 'calc(100vw - 32px)', maxHeight: 'calc(100dvh - 48px)' }),
  });
}

/**
 * Modal com os detalhes de um animal (galeria, etiqueta com os dados, "Quero adotar"), aberta
 * ao clicar num animal da home ou de `/adotar` — mantém o usuário na mesma página. Design do
 * Figma: no desktop, barra de título "Conheça {nome}" + fechar; no celular, tela inteira com a
 * marca da ONG + fechar no topo. O cabeçalho fica fixo e só o conteúdo rola.
 * Abrir com `abrirDetalheAnimal(dialog, animalId)`.
 */
@Component({
  selector: 'app-animal-detalhe-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Sem encapsulamento: o painel e o fundo da modal ficam fora do host (overlay do CDK).
  // Todas as regras do SCSS começam por `.detalhe-animal-*`, então não vazam.
  encapsulation: ViewEncapsulation.None,
  imports: [MatDialogModule, MatIconModule, AnimalDetalheConteudoComponent, LogoOngComponent],
  host: { class: 'detalhe-animal' },
  template: `
    <header class="detalhe-animal__cabecalho">
      <span class="detalhe-animal__marca" aria-hidden="true">
        <app-logo-ong [altura]="23" />
        <span class="detalhe-animal__marca-nome">{{ nomeOng() }}</span>
      </span>
      <h2 mat-dialog-title class="detalhe-animal__titulo">{{ titulo() }}</h2>
      <button type="button" class="detalhe-animal__fechar" mat-dialog-close aria-label="Fechar">
        <mat-icon>close</mat-icon>
      </button>
    </header>

    <div class="detalhe-animal__corpo">
      <app-animal-detalhe-conteudo
        [animalId]="data.animalId"
        (animalCarregado)="aoCarregar($event)"
      />
    </div>
  `,
  styleUrl: './animal-detalhe-dialog.component.scss',
})
export class AnimalDetalheDialogComponent {
  readonly dialogRef = inject(MatDialogRef<AnimalDetalheDialogComponent>);
  readonly data = inject<AnimalDetalheDialogData>(MAT_DIALOG_DATA);
  readonly nomeOng = inject(ConfiguracaoOngService).nomeOng;

  /** "Conheça Amora" quando o animal carrega; antes disso, um título genérico. */
  readonly titulo = signal('Conheça o animal');

  aoCarregar(animal: AnimalRespostaDto | null): void {
    if (animal?.nome) {
      this.titulo.set(`Conheça ${animal.nome}`);
    }
  }
}
