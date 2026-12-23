using System.Text;
using OngAnimais.DTOs;

namespace OngAnimais.Common.Compartilhamento
{
    /// <summary>
    /// Monta o HTML mínimo que os robôs de compartilhamento leem: só as meta tags Open Graph
    /// (título, descrição, imagem, URL) e um link para a página. Não tem script nem estilo — a
    /// CSP do site (<c>script-src 'self'</c>) continua valendo.
    /// </summary>
    public static class PaginaPrevia
    {
        /// <summary>
        /// Imagem padrão de compartilhamento, servida pelo site (<c>frontend/public/compartilhar.png</c>,
        /// 1200 × 630) — usada sem foto do animal e na prévia geral.
        /// </summary>
        public const string ImagemPadrao = "/compartilhar.png";

        /// <summary>
        /// Monta a página com as meta tags da prévia.
        /// </summary>
        /// <param name="previa">Dados da prévia.</param>
        /// <param name="urlSite">Endereço do site, sem "/" no fim (ex.: <c>https://ong.exemplo.org</c>).</param>
        /// <returns>O documento HTML.</returns>
        public static string Montar(PreviaCompartilhamentoDto previa, string urlSite)
        {
            var url = urlSite + previa.Caminho;
            var imagem = Absoluta(previa.ImagemUrl ?? ImagemPadrao, urlSite);

            var html = new StringBuilder();
            html.Append("<!DOCTYPE html>\n<html lang=\"pt-BR\">\n<head>\n");
            html.Append("<meta charset=\"utf-8\">\n");
            html.Append("<title>").Append(Escapar(previa.Titulo)).Append("</title>\n");
            Meta(html, "name", "description", previa.Descricao);
            Meta(html, "property", "og:type", "website");
            Meta(html, "property", "og:locale", "pt_BR");
            Meta(html, "property", "og:site_name", previa.NomeOng);
            Meta(html, "property", "og:title", previa.Titulo);
            Meta(html, "property", "og:description", previa.Descricao);
            Meta(html, "property", "og:url", url);
            Meta(html, "property", "og:image", imagem);
            if (previa.ImagemUrl is null)
            {
                Meta(html, "property", "og:image:type", "image/png");
                Meta(html, "property", "og:image:width", "1200");
                Meta(html, "property", "og:image:height", "630");
            }
            if (!string.IsNullOrEmpty(previa.ImagemAlt))
                Meta(html, "property", "og:image:alt", previa.ImagemAlt);
            Meta(html, "name", "twitter:card", "summary_large_image");
            html.Append("<link rel=\"canonical\" href=\"").Append(Escapar(url)).Append("\">\n");
            html.Append("</head>\n<body>\n");
            html.Append("<h1>").Append(Escapar(previa.Titulo)).Append("</h1>\n");
            html.Append("<p>").Append(Escapar(previa.Descricao)).Append("</p>\n");
            html.Append("<p><a href=\"").Append(Escapar(url)).Append("\">Abrir no site</a></p>\n");
            html.Append("</body>\n</html>\n");
            return html.ToString();
        }

        private static void Meta(StringBuilder html, string atributo, string nome, string valor) =>
            html.Append("<meta ").Append(atributo).Append("=\"").Append(nome)
                .Append("\" content=\"").Append(Escapar(valor)).Append("\">\n");

        private static string Absoluta(string url, string urlSite) =>
            url.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
            url.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
                ? url
                : urlSite + url;

        /// <summary>
        /// Escapa só os caracteres especiais do HTML — os acentos seguem como texto UTF-8
        /// (o <c>HtmlEncoder</c> os trocaria por entidades numéricas).
        /// </summary>
        private static string Escapar(string texto) =>
            texto.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;")
                .Replace("\"", "&quot;").Replace("'", "&#39;");
    }
}
