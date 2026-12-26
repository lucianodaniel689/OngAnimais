/**
 * Endereços de site num texto livre do adotante (observações). Serve só para **avisar** a equipe
 * no painel — o texto continua aceito e é sempre exibido como texto puro (nunca vira link).
 *
 * Conta como link: `http://`/`https://`, `www.` e um endereço com terminação de site conhecida
 * (`exemplo.com`, `loja.com.br`, `bit.ly/x`, `wa.me/...`). Email escrito no texto
 * (`fulano@gmail.com`) não conta — é tirado antes da busca.
 */
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PREFIXO = /https?:\/\/|www\./i;
// Terminação em minúsculas, como os endereços são escritos: "muito.Com certeza" (ponto sem
// espaço no meio da frase) não vira falso alarme.
const DOMINIO =
  /\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|br|ly|io|me|co|gl|gle|to|info|biz|xyz|site|online|app|link|click|top|shop|store|live|tk|ru|cn)(?![\w-])/;

/** `true` quando o texto tem algo que parece endereço de site. */
export function contemLink(texto: string | null | undefined): boolean {
  if (!texto) {
    return false;
  }
  const semEmail = texto.replace(EMAIL, ' ');
  return PREFIXO.test(semEmail) || DOMINIO.test(semEmail);
}
