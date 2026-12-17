/**
 * Link de busca do endereço no Google Maps (abre o app de mapas no celular). Não precisa de
 * chave de API nem carrega nada do Google na página — é só um link.
 */
export function linkMapa(endereco: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco.trim())}`;
}
