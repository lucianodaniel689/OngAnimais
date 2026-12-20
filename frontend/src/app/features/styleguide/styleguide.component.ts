import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { inject } from '@angular/core';
import {
  AnimalRespostaDto,
  EspecieAnimal,
  PorteAnimal,
  SexoAnimal,
  StatusAdocao,
  StatusAnimal,
} from '@app/core/api';
import { ESPECIES } from '@app/core/models';
import {
  AnimalCardComponent,
  AnimalCardEsqueletoComponent,
  ArquivoRejeitado,
  AvatarIniciaisComponent,
  FOTO_SEM_IMAGEM,
  FotoResponsivaDirective,
  CarrosselComponent,
  CarrosselSlideDirective,
  ConfirmDialogComponent,
  ConfirmDialogData,
  LoadingComponent,
  LogoOngComponent,
  MascaraTelefoneDirective,
  FiltroPilulasComponent,
  OpcaoFiltro,
  PaginacaoComponent,
  PerguntaCampo,
  PerguntaCampoComponent,
  SeloComponent,
  StatTileComponent,
  StatusAdocaoBadgeComponent,
  StatusAnimalBadgeComponent,
  UploadImagensComponent,
  controlePergunta,
  telefoneValidator,
} from '@app/shared/components';
import { TipoPergunta } from '@app/core/api';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatRadioModule } from '@angular/material/radio';

interface AmostraCor {
  nome: string;
  variavel: string;
}

/** Página de Styleguide — catálogo vivo dos componentes (Angular Material). */
@Component({
  selector: 'app-styleguide',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatSnackBarModule,
    MatTableModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    StatusAnimalBadgeComponent,
    StatusAdocaoBadgeComponent,
    AnimalCardComponent,
    AnimalCardEsqueletoComponent,
    CarrosselComponent,
    CarrosselSlideDirective,
    UploadImagensComponent,
    StatTileComponent,
    LoadingComponent,
    SeloComponent,
    AvatarIniciaisComponent,
    FotoResponsivaDirective,
    MascaraTelefoneDirective,
    ReactiveFormsModule,
    MatRadioModule,
    LogoOngComponent,
    FiltroPilulasComponent,
    PaginacaoComponent,
    PerguntaCampoComponent,
  ],
  templateUrl: './styleguide.component.html',
  styleUrl: './styleguide.component.scss',
})
export class StyleguideComponent {
  /** Imagem padrão de animal sem foto (exemplo da diretiva `appFoto`). */
  readonly fotoSemImagem = FOTO_SEM_IMAGEM;
  private snackbar = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  /** Exemplo da máscara de telefone (`appTelefone` + `telefoneValidator`). */
  readonly telefoneExemplo = new FormControl('', { nonNullable: true, validators: [telefoneValidator] });

  /** Exemplos de `app-pergunta-campo` (questionário de adoção), um por forma de resposta. */
  readonly perguntasExemplo: PerguntaCampo[] = [
    { enunciado: 'Você mora em casa ou apartamento?', tipo: TipoPergunta.EscolhaUnica, opcoes: ['Casa', 'Apartamento'], obrigatoria: true },
    { enunciado: 'As janelas têm tela de proteção?', tipo: TipoPergunta.SimNao, obrigatoria: true },
    {
      enunciado: 'Quem mais mora com você?',
      ajuda: 'Marque todas que se aplicam.',
      tipo: TipoPergunta.MultiplaEscolha,
      opcoes: ['Crianças', 'Idosos', 'Outros animais'],
      obrigatoria: false,
    },
    { enunciado: 'Por que você quer adotar?', tipo: TipoPergunta.TextoLongo, obrigatoria: false },
  ];
  readonly controlesPerguntaExemplo = this.perguntasExemplo.map((p) => controlePergunta(p));

  abrirSnackbar(): void {
    this.snackbar.open('Animal cadastrado com sucesso! 🐾', 'Fechar', { duration: 4000 });
  }

  aoSelecionarImagensExemplo(arquivos: File[]): void {
    const nomes = arquivos.map((a) => a.name).join(', ');
    this.snackbar.open(`Arquivo(s) aceito(s): ${nomes}`, 'Fechar', { duration: 4000 });
  }

  aoRejeitarImagensExemplo(rejeitados: ArquivoRejeitado[]): void {
    const mensagens = rejeitados.map((r) => `"${r.arquivo.name}": ${r.motivo}`).join(' ');
    this.snackbar.open(mensagens, 'Fechar', { duration: 5000 });
  }

  abrirConfirmacao(): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir animal',
        pergunta: 'Deseja excluir Thor?',
        mensagem: 'Thor não possui registros vinculados.',
        rodape: 'Essa ação não pode ser desfeita.',
        textoConfirmar: 'Excluir',
        perigoso: true,
      } satisfies ConfirmDialogData,
    });
    ref.afterClosed().subscribe((confirmado) => {
      this.snackbar.open(confirmado ? 'Confirmado.' : 'Cancelado.', 'Fechar', { duration: 3000 });
    });
  }

  abrirConfirmacaoComVinculos(): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Excluir animal e vínculos',
        mensagem: 'Thor possui registros vinculados. Tudo isto será excluído junto:',
        itens: [
          { icone: 'description', texto: '2 candidaturas — o histórico será perdido', destaque: true },
          { icone: 'vaccines', texto: '1 vacina' },
          { icone: 'photo_library', texto: '3 fotos (os arquivos também são apagados)' },
        ],
        rodape: 'Essa ação não pode ser desfeita.',
        textoConfirmar: 'Excluir tudo',
        perigoso: true,
      } satisfies ConfirmDialogData,
    });
    ref.afterClosed().subscribe((confirmado) => {
      this.snackbar.open(confirmado ? 'Confirmado.' : 'Cancelado.', 'Fechar', { duration: 3000 });
    });
  }

  readonly cores: AmostraCor[] = [
    { nome: 'Primária', variavel: '--cor-primaria' },
    { nome: 'Primária escura', variavel: '--cor-primaria-escura' },
    { nome: 'Primária clara', variavel: '--cor-primaria-clara' },
    { nome: 'Secundária', variavel: '--cor-secundaria' },
    { nome: 'Secundária escura', variavel: '--cor-secundaria-escura' },
    { nome: 'Secundária clara', variavel: '--cor-secundaria-clara' },
    { nome: 'Realce', variavel: '--cor-realce' },
    { nome: 'Sucesso', variavel: '--cor-sucesso' },
    { nome: 'Sucesso escura (texto)', variavel: '--cor-sucesso-escura' },
    { nome: 'Alerta', variavel: '--cor-alerta' },
    { nome: 'Alerta escura (texto)', variavel: '--cor-alerta-escura' },
    { nome: 'Perigo', variavel: '--cor-perigo' },
    { nome: 'Perigo escura (texto)', variavel: '--cor-perigo-escura' },
    { nome: 'Info', variavel: '--cor-info' },
    { nome: 'Texto', variavel: '--cor-texto' },
    { nome: 'Texto suave', variavel: '--cor-texto-suave' },
    { nome: 'Borda (barbante)', variavel: '--cor-borda' },
    { nome: 'Superfície', variavel: '--cor-superficie' },
  ];

  /** Exemplo do `app-filtro-pilulas` (com contagem; "Ave" com zero fica desabilitada). */
  readonly opcoesFiltroExemplo: OpcaoFiltro[] = [
    { valor: 'Cachorro', rotulo: 'Cachorro', quantidade: 3 },
    { valor: 'Gato', rotulo: 'Gato', quantidade: 4 },
    { valor: 'Ave', rotulo: 'Ave', quantidade: 0 },
  ];
  readonly filtroExemplo = signal<string | null>(null);

  /** Exemplo do `app-paginacao`. */
  readonly paginaExemplo = signal(1);
  readonly tamanhoExemplo = signal(10);

  readonly statusAnimal: StatusAnimal[] = [
    StatusAnimal.Disponivel,
    StatusAnimal.Reservado,
    StatusAnimal.EmTratamento,
    StatusAnimal.Adotado,
  ];
  readonly statusAdocao: StatusAdocao[] = [
    StatusAdocao.Pendente,
    StatusAdocao.Aprovada,
    StatusAdocao.Concluida,
    StatusAdocao.Recusada,
    StatusAdocao.Cancelada,
  ];
  readonly especies: EspecieAnimal[] = ESPECIES;

  readonly animalExemplo: AnimalRespostaDto = {
    id: 1,
    nome: 'Thor',
    especie: EspecieAnimal.Cachorro,
    sexo: SexoAnimal.Macho,
    idadeAproximada: '2 anos',
    porte: PorteAnimal.Medio,
    descricao: 'Brincalhão, vacinado e sociável com crianças e outros animais.',
    status: StatusAnimal.Disponivel,
    dataCadastro: new Date().toISOString(),
    ativo: true,
  };

  readonly colunasTabela = ['nome', 'especie', 'status'];
  readonly animaisTabela: AnimalRespostaDto[] = [
    this.animalExemplo,
    {
      id: 2,
      nome: 'Mia',
      especie: EspecieAnimal.Gato,
      sexo: SexoAnimal.Femea,
      idadeAproximada: '1 ano',
      porte: PorteAnimal.Pequeno,
      status: StatusAnimal.Reservado,
      dataCadastro: new Date().toISOString(),
      ativo: true,
    },
  ];
}
