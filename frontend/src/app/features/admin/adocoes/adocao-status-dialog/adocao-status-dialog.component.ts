import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { AdocaoRespostaDto, StatusAdocao } from '@app/core/api';
import { StatusAdocaoBadgeComponent } from '@app/shared/components';

/**
 * Transições de status permitidas (espelho da máquina de status do backend —
 * `AdocaoModulo.TransicoesPermitidas`). Fora disso o backend responde 400.
 * 'Recusada' e 'Cancelada' são finais; 'Concluida' só pode ser cancelada (devolução).
 */
export const TRANSICOES_PERMITIDAS: Record<StatusAdocao, StatusAdocao[]> = {
  [StatusAdocao.Pendente]: [StatusAdocao.Aprovada, StatusAdocao.Recusada, StatusAdocao.Cancelada],
  [StatusAdocao.Aprovada]: [StatusAdocao.Concluida, StatusAdocao.Recusada, StatusAdocao.Cancelada],
  [StatusAdocao.Concluida]: [StatusAdocao.Cancelada],
  [StatusAdocao.Recusada]: [],
  [StatusAdocao.Cancelada]: [],
};

/** Opção do diálogo: a transição, o rótulo da ação e o que ela faz com o animal. */
interface OpcaoStatus {
  status: StatusAdocao;
  rotulo: string;
  efeito: string;
}

/** Dados de entrada do `AdocaoStatusDialogComponent`. */
export interface AdocaoStatusDialogData {
  adocao: AdocaoRespostaDto;
}

/** Resultado retornado quando o usuário confirma a mudança de status. */
export interface AdocaoStatusDialogResultado {
  status: StatusAdocao;
  observacoes?: string;
}

/**
 * Diálogo para alterar o status de uma solicitação de adoção (design do Figma "Alterar status da
 * adoção"): resumo "adotante → animal" com o status atual, as transições válidas em cartões de
 * escolha — cada uma explicando o efeito no animal — e as observações. Nenhuma opção vem marcada
 * (aprovar/recusar sem querer é pior que um clique a mais). As observações vêm preenchidas com as
 * atuais: o `PUT` grava o campo inteiro, e começar vazio apagaria a mensagem do adotante.
 * Uso: `dialog.open(AdocaoStatusDialogComponent, { data: { adocao } })`.
 */
@Component({
  selector: 'app-adocao-status-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
    StatusAdocaoBadgeComponent,
  ],
  templateUrl: './adocao-status-dialog.component.html',
  styleUrl: './adocao-status-dialog.component.scss',
})
export class AdocaoStatusDialogComponent {
  private fb = inject(FormBuilder);
  readonly dialogRef = inject(MatDialogRef<AdocaoStatusDialogComponent>);
  readonly data = inject<AdocaoStatusDialogData>(MAT_DIALOG_DATA);

  /** Só as transições válidas a partir do status atual. */
  readonly opcoes: OpcaoStatus[] = opcoesDeStatus(this.data.adocao);

  readonly form = this.fb.group({
    status: this.fb.control<StatusAdocao | null>(null, Validators.required),
    observacoes: this.fb.nonNullable.control(this.data.adocao.observacoes ?? ''),
  });

  constructor() {
    // Moldura do padrão `.dialogo` (`styles/_padroes.scss`): 440px no desktop, quase tela cheia no celular.
    this.dialogRef.addPanelClass('dialogo-painel');
  }

  confirmar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.dialogRef.close({
      status: v.status!,
      observacoes: v.observacoes || undefined,
    } satisfies AdocaoStatusDialogResultado);
  }
}

/** Rótulo e efeito de cada transição, com o nome do animal e o primeiro nome do adotante. */
function opcoesDeStatus(adocao: AdocaoRespostaDto): OpcaoStatus[] {
  const animal = adocao.nomeAnimal ?? 'o animal';
  const adotante = adocao.nomeAdotante?.trim().split(/\s+/)[0] || 'o adotante';
  const atual = adocao.status ?? StatusAdocao.Pendente;
  const aprovada = atual === StatusAdocao.Aprovada;
  const textos: Record<StatusAdocao, Omit<OpcaoStatus, 'status'>> = {
    [StatusAdocao.Pendente]: { rotulo: 'Pendente', efeito: '' },
    [StatusAdocao.Aprovada]: { rotulo: 'Aprovar', efeito: `Reserva ${animal} para ${adotante}.` },
    [StatusAdocao.Concluida]: {
      rotulo: 'Concluir adoção',
      efeito: `${animal} vai para a casa de ${adotante}; as outras candidaturas pendentes são recusadas.`,
    },
    [StatusAdocao.Recusada]: {
      rotulo: 'Recusar',
      efeito: aprovada
        ? `Desfaz a reserva — ${animal} volta a ficar disponível.`
        : `Recusa esta candidatura sem reservar ${animal}.`,
    },
    [StatusAdocao.Cancelada]:
      atual === StatusAdocao.Concluida
        ? { rotulo: 'Registrar devolução', efeito: `${animal} volta para a ONG, em tratamento (triagem).` }
        : {
            rotulo: 'Cancelar',
            efeito: aprovada
              ? `Encerra esta candidatura — ${animal} volta a ficar disponível.`
              : `Encerra esta candidatura sem reservar ${animal}.`,
          },
  };
  return TRANSICOES_PERMITIDAS[atual].map((status) => ({ status, ...textos[status] }));
}
