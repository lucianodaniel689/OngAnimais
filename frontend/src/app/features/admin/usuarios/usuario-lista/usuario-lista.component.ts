import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PerfilUsuario, UsuarioRespostaDto, UsuarioService } from '@app/core/api';
import { ROTULO_PERFIL_USUARIO } from '@app/core/models';
import { AuthService } from '@app/core/auth/auth.service';
import { mensagemErro } from '@app/core/http/error.interceptor';
import {
  AvatarIniciaisComponent,
  LoadingComponent,
  MudancaPagina,
  PaginacaoComponent,
} from '@app/shared/components';
import { OrdenacaoLista } from '@app/core/listas/ordenacao-lista';
import { telaPequena } from '@app/core/layout/breakpoint.util';
import {
  UsuarioFichaDialogComponent,
  UsuarioFichaDialogData,
  UsuarioFichaDialogResultado,
} from '../usuario-ficha-dialog/usuario-ficha-dialog.component';
import {
  UsuarioResetSenhaDialogComponent,
  UsuarioResetSenhaDialogData,
  UsuarioResetSenhaDialogResultado,
} from '../usuario-reset-senha-dialog/usuario-reset-senha-dialog.component';

const TAMANHOS_PAGINA = [10, 20, 50];

/** Colunas ordenáveis (whitelist do backend: `nome`, `email`, `dataCriacao`). */
type ColunaOrdenavel = 'nome' | 'email' | 'dataCriacao';

/**
 * Funcionários (usuários com login) no modelo de "Animais cadastrados": busca + situação (no
 * celular atrás de "Filtros"), resumo dos filtros, tabela no desktop e cartões no celular, ordenação
 * pelos cabeçalhos e paginação. A linha/cartão abre a ficha em modal (editar, excluir, resetar senha).
 */
@Component({
  selector: 'app-usuario-lista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DatePipe,
    NgTemplateOutlet,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    AvatarIniciaisComponent,
    LoadingComponent,
    PaginacaoComponent,
  ],
  templateUrl: './usuario-lista.component.html',
  styleUrl: './usuario-lista.component.scss',
})
export class UsuarioListaComponent {
  private fb = inject(FormBuilder);
  private usuarioService = inject(UsuarioService);
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private dialog = inject(MatDialog);
  private snackbar = inject(MatSnackBar);

  /** True em telas pequenas (≤ 768px): cartões em vez de tabela, filtros recolhidos. */
  protected readonly mobile = telaPequena();

  /** No celular os filtros começam recolhidos — a tabela aparece primeiro. */
  readonly filtrosAbertos = signal(false);

  readonly tamanhosPagina = TAMANHOS_PAGINA;

  /** Rótulo amigável do perfil. */
  rotuloPerfil(perfil: PerfilUsuario | undefined): string {
    return perfil ? ROTULO_PERFIL_USUARIO[perfil] : '—';
  }

  /** Id do funcionário logado — usado para impedir que ele exclua a própria conta. */
  readonly meuId = computed(() => this.auth.usuario()?.id);

  readonly filtros = this.fb.nonNullable.group({
    busca: [''],
    ativo: [null as boolean | null],
  });

  /** Valores dos filtros como signal (resumo e contagem do botão "Filtros"). */
  private readonly valoresFiltros = signal(this.filtros.getRawValue());

  /** Situação em uso — "Filtros (1)" no celular. */
  readonly qtdFiltrosAtivos = computed(() => (this.valoresFiltros().ativo === null ? 0 : 1));

  /** '"maria" · Inativo' — só com algum filtro em uso. */
  readonly resumoFiltros = computed(() => {
    const f = this.valoresFiltros();
    const partes = [
      f.busca?.trim() ? `"${f.busca.trim()}"` : '',
      f.ativo === true ? 'Ativo' : f.ativo === false ? 'Inativo' : '',
    ].filter(Boolean);
    return partes.length ? partes.join(' · ') : null;
  });

  readonly usuarios = signal<UsuarioRespostaDto[]>([]);
  readonly total = signal(0);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);

  readonly pagina = signal(1);
  readonly tamanhoPagina = signal(10);
  readonly ordenacao = new OrdenacaoLista<ColunaOrdenavel>('nome', false, ['dataCriacao']);

  constructor() {
    // Filtro pré-aplicado via query param (ex.: KPI "Funcionários ativos" do dashboard).
    const ativoInicial = this.route.snapshot.queryParamMap.get('ativo');
    if (ativoInicial === 'true' || ativoInicial === 'false') {
      this.filtros.patchValue({ ativo: ativoInicial === 'true' }, { emitEvent: false });
    }
    this.valoresFiltros.set(this.filtros.getRawValue());

    // O resumo acompanha na hora; a busca no servidor espera a digitação parar.
    this.filtros.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.valoresFiltros.set(this.filtros.getRawValue()));

    this.filtros.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.pagina.set(1);
      this.carregar();
    });

    this.carregar();
  }

  aoPaginar(evento: MudancaPagina): void {
    this.pagina.set(evento.pagina);
    this.tamanhoPagina.set(evento.tamanhoPagina);
    this.carregar();
  }

  ordenar(coluna: ColunaOrdenavel): void {
    this.ordenacao.alternar(coluna);
    this.pagina.set(1);
    this.carregar();
  }

  limparFiltros(): void {
    this.filtros.reset({ busca: '', ativo: null });
  }

  /**
   * Abre a ficha do funcionário em modal (clique na linha). Edição e exclusão acontecem dentro
   * da própria modal; aqui só recarregamos a lista se algo mudou e abrimos o reset de senha
   * quando essa for a ação escolhida.
   */
  abrirFicha(usuario: UsuarioRespostaDto): void {
    const ref = this.dialog.open<
      UsuarioFichaDialogComponent,
      UsuarioFichaDialogData,
      UsuarioFichaDialogResultado
    >(UsuarioFichaDialogComponent, {
      data: { usuario, ehVoce: usuario.id === this.meuId() },
      autoFocus: false,
      // A ficha trata Esc/clique fora sozinha (não fecha durante a edição) e sempre devolve
      // um resultado — ver UsuarioFichaDialogComponent.
      disableClose: true,
    });

    ref.afterClosed().subscribe((resultado) => {
      if (resultado?.alterado) {
        this.carregar();
      }
      if (resultado?.resetarSenha) {
        this.resetarSenha(resultado.usuario ?? usuario);
      }
    });
  }

  /**
   * Abre o diálogo de reset de senha (Admin define uma nova senha sem a atual —
   * cenário de senha esquecida). Para a própria conta a ação fica desabilitada na ficha:
   * o caminho é "Meu perfil", que exige a senha atual.
   */
  private resetarSenha(usuario: UsuarioRespostaDto): void {
    const ref = this.dialog.open(UsuarioResetSenhaDialogComponent, {
      data: { usuario } satisfies UsuarioResetSenhaDialogData,
    });

    ref.afterClosed().subscribe((resultado: UsuarioResetSenhaDialogResultado | undefined) => {
      if (!resultado) {
        return;
      }
      this.usuarioService
        .usuarioResetarSenha({
          id: usuario.id!,
          usuarioResetSenhaDto: { novaSenha: resultado.novaSenha },
        })
        .subscribe({
          next: () => {
            this.snackbar.open(`Senha de "${usuario.nome}" resetada com sucesso.`, 'Fechar', {
              duration: 4000,
            });
          },
          error: (err) => {
            this.snackbar.open(mensagemErro(err, 'Não foi possível resetar a senha.'), 'Fechar', {
              duration: 5000,
            });
          },
        });
    });
  }

  private carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    const f = this.filtros.getRawValue();

    this.usuarioService
      .usuarioListar({
        busca: f.busca || undefined,
        ativo: f.ativo ?? undefined,
        pagina: this.pagina(),
        tamanhoPagina: this.tamanhoPagina(),
        ordenarPor: this.ordenacao.coluna(),
        descendente: this.ordenacao.descendente(),
      })
      .pipe(
        map((r) => r.dados),
        catchError(() => {
          this.erro.set('Não foi possível carregar os funcionários agora.');
          return of(null);
        }),
      )
      .subscribe((pag) => {
        this.carregando.set(false);
        this.usuarios.set(pag?.itens ?? []);
        this.total.set(pag?.totalItens ?? 0);
      });
  }
}
