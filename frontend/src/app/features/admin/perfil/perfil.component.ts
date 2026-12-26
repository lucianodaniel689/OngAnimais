import {
  ChangeDetectionStrategy,
  Component,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, map, of } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PerfilUsuario, UsuarioRespostaDto, UsuarioService } from '@app/core/api';
import { ROTULO_PERFIL_USUARIO } from '@app/core/models';
import { mensagemErro } from '@app/core/http/error.interceptor';
import { AuthService } from '@app/core/auth/auth.service';
import { igualAoCampo } from '@app/core/forms/validadores';
import { AvatarIniciaisComponent, LoadingComponent, SeloComponent } from '@app/shared/components';

/** Mensagem do backend para a senha atual errada — vira erro no próprio campo. */
const SENHA_ATUAL_INCORRETA = 'Senha atual incorreta.';

/**
 * Página de autoatendimento do funcionário (design do Figma "Meu perfil"): etiqueta com a conta
 * (avatar quadrado, nome, email, perfil/situação, "No painel desde") e dois cartões independentes
 * no padrão `.formulario__*` — "Dados pessoais" (`PUT /me`) e "Trocar senha" (`PUT /me/senha`),
 * cada um com o próprio botão, confirmação verde ao salvar e os campos travados enquanto salva.
 */
@Component({
  selector: 'app-perfil',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    LoadingComponent,
    AvatarIniciaisComponent,
    SeloComponent,
  ],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.scss',
})
export class PerfilComponent {
  private fb = inject(FormBuilder);
  private usuarioService = inject(UsuarioService);
  private auth = inject(AuthService);
  /** Conta logada (cabeçalho da página). */
  readonly usuario = signal<UsuarioRespostaDto | null>(null);
  readonly ehAdmin = computed(() => this.usuario()?.perfil === PerfilUsuario.Admin);
  readonly rotuloPerfil = computed(() => {
    const perfil = this.usuario()?.perfil;
    return perfil ? ROTULO_PERFIL_USUARIO[perfil] : '—';
  });

  readonly carregandoDados = signal(true);
  readonly dadosSalvos = signal(false);
  readonly senhaAlterada = signal(false);
  readonly esconderSenha = signal(true);
  /**
   * "Senha atual" só aceita digitação depois que a pessoa toca/foca o campo: enquanto está
   * `readonly`, o navegador não o preenche sozinho ao abrir a página com uma senha salva (antiga
   * ou de outra conta — dava "Senha atual incorreta"). O `pointerdown` libera antes do foco, para
   * o teclado do celular abrir no primeiro toque; o `focus` cobre quem chega pelo Tab.
   */
  readonly senhaAtualLiberada = signal(false);
  readonly salvandoDados = signal(false);
  readonly erroDados = signal<string | null>(null);

  readonly alterandoSenha = signal(false);
  readonly erroSenha = signal<string | null>(null);

  readonly formDados = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
  });

  readonly formSenha = this.fb.nonNullable.group({
    senhaAtual: ['', [Validators.required]],
    novaSenha: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
    confirmarSenha: ['', [Validators.required, igualAoCampo('novaSenha')]],
  });

  // Referência ao FormGroupDirective (não só o FormGroup): reset() no FormGroup
  // limpa os valores, mas não a flag `submitted` da diretiva — sem isso, os
  // campos vazios reapareceriam com erro de "obrigatório" logo após o sucesso.
  @ViewChild('formSenhaDirective') private formSenhaDirective?: FormGroupDirective;

  constructor() {
    this.carregarMeusDados();
    // Mudar a nova senha reavalia a confirmação; mexer num cartão tira a confirmação verde dele.
    this.formSenha.controls.novaSenha.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() =>
        this.formSenha.controls.confirmarSenha.updateValueAndValidity({ emitEvent: false }),
      );
    this.formDados.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.dadosSalvos.set(false));
    this.formSenha.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.senhaAlterada.set(false));
  }

  salvarDados(): void {
    if (this.formDados.invalid) {
      this.formDados.markAllAsTouched();
      return;
    }

    const v = this.formDados.getRawValue();
    this.salvandoDados.set(true);
    this.erroDados.set(null);
    this.dadosSalvos.set(false);
    this.formDados.disable({ emitEvent: false });

    // Endpoint de autoatendimento (PUT /me): opera sobre o usuário autenticado
    // via claims do JWT — funciona para qualquer perfil (o PUT /{id} é só de Admin).
    this.usuarioService
      .usuarioAtualizarMe({
        usuarioMeUpdateDto: { nome: v.nome, email: v.email },
      })
      .subscribe({
        next: (r) => {
          this.salvandoDados.set(false);
          this.formDados.enable({ emitEvent: false });
          this.dadosSalvos.set(true);
          if (r.dados) {
            this.usuario.set(r.dados);
          }
          // O nome do topo vem do token: renovar a sessão traz um token com o nome novo
          this.auth.renovar().subscribe();
        },
        error: (err) => {
          this.salvandoDados.set(false);
          this.formDados.enable({ emitEvent: false });
          this.erroDados.set(mensagemErro(err, 'Não foi possível salvar seus dados.'));
        },
      });
  }

  alterarSenha(): void {
    if (this.formSenha.invalid) {
      this.formSenha.markAllAsTouched();
      return;
    }

    const v = this.formSenha.getRawValue();
    this.alterandoSenha.set(true);
    this.erroSenha.set(null);
    this.senhaAlterada.set(false);
    this.formSenha.disable({ emitEvent: false });

    this.usuarioService
      .usuarioAlterarMinhaSenha({
        usuarioSenhaDto: { senhaAtual: v.senhaAtual, novaSenha: v.novaSenha },
      })
      .subscribe({
        next: () => {
          this.alterandoSenha.set(false);
          this.formSenha.enable({ emitEvent: false });
          this.formSenhaDirective?.resetForm();
          this.senhaAtualLiberada.set(false);
          this.senhaAlterada.set(true);
        },
        error: (err) => {
          this.alterandoSenha.set(false);
          this.formSenha.enable({ emitEvent: false });
          const msg = mensagemErro(err, 'Não foi possível alterar a senha.');
          if (msg === SENHA_ATUAL_INCORRETA) {
            // Erro no próprio campo (como no Figma), não na faixa do topo.
            const campo = this.formSenha.controls.senhaAtual;
            campo.setErrors({ incorreta: true });
            campo.markAsTouched();
          } else {
            this.erroSenha.set(msg);
          }
        },
      });
  }

  private carregarMeusDados(): void {
    this.usuarioService
      .usuarioObterMe()
      .pipe(
        map((r) => r.dados),
        catchError(() => {
          this.erroDados.set('Não foi possível carregar seus dados.');
          return of(null);
        }),
      )
      .subscribe((usuario) => {
        this.carregandoDados.set(false);
        if (!usuario) {
          return;
        }
        this.usuario.set(usuario);
        this.formDados.patchValue(
          {
            nome: usuario.nome ?? '',
            email: usuario.email ?? '',
          },
          { emitEvent: false },
        );
      });
  }
}
