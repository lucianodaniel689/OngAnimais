import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PerfilUsuario, UsuarioService } from '@app/core/api';
import { ROTULO_PERFIL_USUARIO } from '@app/core/models';
import { mensagemErro } from '@app/core/http/error.interceptor';
import { igualAoCampo } from '@app/core/forms/validadores';

/**
 * Formulário de cadastro de funcionário (área administrativa — design do Figma "Cadastrar
 * funcionário", no padrão `.formulario__*`). Só cadastro: a edição e a exclusão acontecem na
 * ficha do funcionário em modal (`UsuarioFichaDialogComponent`), aberta ao clicar na linha da
 * lista. A confirmação de senha é só da tela (o backend recebe uma senha).
 */
@Component({
  selector: 'app-usuario-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatRadioModule,
  ],
  templateUrl: './usuario-form.component.html',
  styleUrl: './usuario-form.component.scss',
})
export class UsuarioFormComponent {
  private fb = inject(FormBuilder);
  private usuarioService = inject(UsuarioService);
  private router = inject(Router);
  private snackbar = inject(MatSnackBar);

  /** Cartões de escolha do perfil, com o que cada um pode fazer. */
  readonly perfis = [
    {
      valor: PerfilUsuario.Comum,
      rotulo: ROTULO_PERFIL_USUARIO[PerfilUsuario.Comum],
      descricao: 'cuida de animais, vacinas e adoções',
    },
    {
      valor: PerfilUsuario.Admin,
      rotulo: ROTULO_PERFIL_USUARIO[PerfilUsuario.Admin],
      descricao: 'também gerencia funcionários, auditoria e configurações',
    },
  ];

  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly esconderSenha = signal(true);
  /** Já houve uma tentativa de enviar com erro — liga o resumo "Confira os N campos destacados". */
  private readonly tentouEnviar = signal(false);

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    senha: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
    confirmarSenha: ['', [Validators.required, igualAoCampo('senha')]],
    perfil: [PerfilUsuario.Comum, [Validators.required]],
  });

  constructor() {
    // Mudar a senha depois de confirmar reavalia a confirmação.
    this.form.controls.senha.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.confirmarSenha.updateValueAndValidity({ emitEvent: false }));
  }

  /** Quantos campos estão inválidos depois de uma tentativa de envio (resumo do topo). */
  camposComErro(): number {
    if (!this.tentouEnviar()) {
      return 0;
    }
    return Object.values(this.form.controls).filter((c) => c.invalid).length;
  }

  enviar(): void {
    if (this.form.invalid) {
      this.tentouEnviar.set(true);
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    this.carregando.set(true);
    this.erro.set(null);
    this.form.disable();

    this.usuarioService
      .usuarioRegistrar({
        usuarioRegistroDto: { nome: v.nome, email: v.email, senha: v.senha, perfil: v.perfil },
      })
      .subscribe({
        next: (r) => {
          this.carregando.set(false);
          this.snackbar.open(`Funcionário "${r.dados?.nome}" cadastrado com sucesso!`, 'Fechar', {
            duration: 4000,
          });
          this.router.navigateByUrl('/admin/usuarios');
        },
        error: (err) => {
          this.carregando.set(false);
          this.form.enable();
          this.erro.set(mensagemErro(err, 'Não foi possível salvar o funcionário.'));
        },
      });
  }
}

