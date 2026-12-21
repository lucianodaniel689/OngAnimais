using System.ComponentModel.DataAnnotations;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// Token do link do questionário. Vai no <b>corpo</b> da requisição, nunca na URL da API —
    /// assim não aparece em rotas registradas pela telemetria.
    /// </summary>
    public class QuestionarioTokenDto
    {
        /// <summary>
        /// Token recebido no link (base64url).
        /// </summary>
        [Required(ErrorMessage = "Link inválido.")]
        [StringLength(100, MinimumLength = 20, ErrorMessage = "Link inválido.")]
        [RegularExpression("^[A-Za-z0-9_-]+$", ErrorMessage = "Link inválido.")]
        public string Token { get; set; } = string.Empty;
    }
}
