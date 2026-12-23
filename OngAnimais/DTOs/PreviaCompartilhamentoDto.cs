namespace OngAnimais.DTOs
{
    /// <summary>
    /// Dados da prévia de um link do site (Open Graph) — o cartão que o WhatsApp, o Facebook e
    /// afins mostram ao compartilhar uma página. Montado pelo <c>CompartilhamentoModulo</c>.
    /// </summary>
    public class PreviaCompartilhamentoDto
    {
        /// <summary>
        /// Nome da ONG (<c>og:site_name</c>).
        /// </summary>
        public string NomeOng { get; set; } = string.Empty;

        /// <summary>
        /// Título do cartão (<c>og:title</c>).
        /// </summary>
        public string Titulo { get; set; } = string.Empty;

        /// <summary>
        /// Texto do cartão (<c>og:description</c>).
        /// </summary>
        public string Descricao { get; set; } = string.Empty;

        /// <summary>
        /// Imagem do cartão: URL relativa ao site (ex.: <c>/uploads/animais/{guid}-800.webp</c>)
        /// ou absoluta (foto externa). Nula = imagem padrão de compartilhamento do site.
        /// </summary>
        public string? ImagemUrl { get; set; }

        /// <summary>
        /// Texto alternativo da imagem (<c>og:image:alt</c>).
        /// </summary>
        public string? ImagemAlt { get; set; }

        /// <summary>
        /// Caminho da página compartilhada no site (ex.: <c>/animais/5</c>) — vira o <c>og:url</c>.
        /// </summary>
        public string Caminho { get; set; } = "/";
    }
}
