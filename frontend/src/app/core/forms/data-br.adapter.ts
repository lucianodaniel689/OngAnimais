import { Injectable, Provider } from '@angular/core';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
  MAT_NATIVE_DATE_FORMATS,
  NativeDateAdapter,
} from '@angular/material/core';

/**
 * Datas do datepicker no formato brasileiro. O `NativeDateAdapter` puro segue o `LOCALE_ID`
 * (en-US): mostrava "10/18/2026" e não entendia "18/10/2026" digitado (virava "Data inválida").
 * Com `MAT_DATE_LOCALE = 'pt-BR'` a exibição e o calendário (meses, dias da semana) já saem em
 * português; aqui só a leitura do texto digitado passa a ser "dd/mm/aaaa".
 */
@Injectable()
export class DataBrAdapter extends NativeDateAdapter {
  override parse(valor: unknown, formato?: object): Date | null {
    if (typeof valor !== 'string') {
      return super.parse(valor, formato);
    }
    const texto = valor.trim();
    if (!texto) {
      return null;
    }
    const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto);
    if (!partes) {
      return this.invalid();
    }
    const [dia, mes, ano] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
    const data = new Date(ano, mes - 1, dia);
    // 31/02 "rola" para março no Date — recusa em vez de aceitar outra data.
    return data.getMonth() === mes - 1 && data.getDate() === dia ? data : this.invalid();
  }
}

/** Providers do datepicker em pt-BR — use no lugar de `provideNativeDateAdapter()`. */
export function provideDataBr(): Provider[] {
  return [
    { provide: DateAdapter, useClass: DataBrAdapter },
    { provide: MAT_DATE_FORMATS, useValue: MAT_NATIVE_DATE_FORMATS },
    { provide: MAT_DATE_LOCALE, useValue: 'pt-BR' },
  ];
}
