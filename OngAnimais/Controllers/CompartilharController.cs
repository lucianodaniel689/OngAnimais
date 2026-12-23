using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OngAnimais.Common.Compartilhamento;
using OngAnimais.Modulos;

namespace OngAnimais.Controllers
{
    /// <summary>
    /// Prévia dos links do site para os robôs de compartilhamento (WhatsApp, Facebook,
    /// Telegram...), que não executam JavaScript. O Caddy (<c>frontend/Caddyfile</c>) reescreve
    /// para cá só as requisições desses robôs — <c>/animais/{id}</c> vira
    /// <c>/api/compartilhar/animal/{id}</c> e as demais páginas, <c>/api/compartilhar/site</c>.
    /// </summary>
    /// <remarks>
    /// Exceção deliberada ao <c>ApiResponse</c>: responde <c>text/html</c>, que é o que o robô lê.
    /// Fora do Swagger (e do client gerado do Angular) — não é para o site chamar.
    /// </remarks>
    [ApiController]
    [Route("api/compartilhar")]
    [AllowAnonymous]
    [ApiExplorerSettings(IgnoreApi = true)]
    public class CompartilharController : ControllerBase
    {
        /// <summary>
        /// Por quanto tempo o robô (ou um cache no caminho) pode reaproveitar a prévia.
        /// Curto: trocar a foto principal aparece na próxima prévia, sem esperar um dia.
        /// </summary>
        private const string CacheControl = "public, max-age=600";

        private readonly CompartilhamentoModulo _modulo;

        /// <summary>
        /// Inicializa o controller com o módulo de compartilhamento.
        /// </summary>
        /// <param name="modulo">Módulo que monta as prévias.</param>
        public CompartilharController(CompartilhamentoModulo modulo)
        {
            _modulo = modulo;
        }

        /// <summary>
        /// Prévia da página de um animal. Animal inexistente ou inativo → prévia geral do site
        /// com <c>404</c>.
        /// </summary>
        /// <param name="id">ID do animal.</param>
        /// <returns>HTML com as meta tags Open Graph.</returns>
        [HttpGet("animal/{id:int}")]
        public async Task<IActionResult> Animal(int id)
        {
            var previa = await _modulo.ObterPreviaAnimalAsync(id);
            if (previa is null)
                return Html(await _modulo.ObterPreviaSiteAsync(), StatusCodes.Status404NotFound);

            return Html(previa, StatusCodes.Status200OK);
        }

        /// <summary>
        /// Prévia geral do site (home, "Quero adotar" e demais páginas).
        /// </summary>
        /// <returns>HTML com as meta tags Open Graph.</returns>
        [HttpGet("site")]
        public async Task<IActionResult> Site() =>
            Html(await _modulo.ObterPreviaSiteAsync(), StatusCodes.Status200OK);

        private ContentResult Html(DTOs.PreviaCompartilhamentoDto previa, int status)
        {
            // Atrás do Caddy, o Host é o do site (o Caddy repassa o original) e o esquema vem do
            // X-Forwarded-Proto (ProxyReverso:Habilitado).
            var urlSite = $"{Request.Scheme}://{Request.Host}";
            Response.Headers.CacheControl = CacheControl;
            return new ContentResult
            {
                Content = PaginaPrevia.Montar(previa, urlSite),
                ContentType = "text/html; charset=utf-8",
                StatusCode = status
            };
        }
    }
}
