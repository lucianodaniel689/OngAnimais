import { SituacaoQuestionario } from '@app/core/api';
import { SeloCor } from '@app/shared/components';

/** Cor do selo da situação do questionário — mesma na ficha e na lista de adoções. */
export function corSituacaoQuestionario(situacao: SituacaoQuestionario | null | undefined): SeloCor {
  switch (situacao) {
    case SituacaoQuestionario.Respondido:
      return 'sucesso';
    case SituacaoQuestionario.Enviado:
      return 'info';
    case SituacaoQuestionario.Expirado:
      return 'alerta';
    default:
      return 'neutro';
  }
}
