/**
 * Ambiente de produção.
 * O site e a API saem do mesmo endereço: o Caddy (`frontend/Caddyfile`) serve o Angular e
 * repassa `/api` e `/uploads` para a API. Por isso `apiUrl` fica vazio (caminhos relativos,
 * sem CORS). Só preencha se a API passar a morar em outro domínio — e aí libere esse site em
 * `Cors:AllowedOrigins` da API.
 */
export const environment = {
  producao: true,
  apiUrl: '',
};
