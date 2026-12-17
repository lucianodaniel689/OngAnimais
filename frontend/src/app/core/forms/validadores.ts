import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validador de **campo** para confirmações ("Confirmar senha"): o valor precisa ser igual ao do
 * campo irmão `nomeDoCampo`. O erro (`senhasDiferentes`) fica no próprio campo de confirmação, então
 * aparece no `mat-error` dele. Quem usa reavalia a confirmação quando o campo original muda:
 * `form.controls.senha.valueChanges.subscribe(() => form.controls.confirmar.updateValueAndValidity())`.
 */
export function igualAoCampo(nomeDoCampo: string): ValidatorFn {
  return (controle: AbstractControl): ValidationErrors | null => {
    const original = controle.parent?.get(nomeDoCampo)?.value;
    return controle.value && original !== undefined && controle.value !== original
      ? { senhasDiferentes: true }
      : null;
  };
}

/**
 * Validador de **campo** de data: o valor (um `Date`) não pode ser anterior ao do campo irmão
 * `nomeDoCampo` (ex.: próxima dose antes da aplicação). Compara só o dia. Campo vazio passa (use
 * `Validators.required` para obrigar). Erro: `antesDoCampo`. Como em `igualAoCampo`, reavalie
 * quando o campo de referência mudar.
 */
export function naoAntesDoCampo(nomeDoCampo: string): ValidatorFn {
  return (controle: AbstractControl): ValidationErrors | null => {
    const valor = controle.value as Date | null;
    const referencia = controle.parent?.get(nomeDoCampo)?.value as Date | null | undefined;
    if (!(valor instanceof Date) || !(referencia instanceof Date)) {
      return null;
    }
    const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    return dia(valor) < dia(referencia) ? { antesDoCampo: true } : null;
  };
}
