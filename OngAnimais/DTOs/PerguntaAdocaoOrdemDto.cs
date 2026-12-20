using System.ComponentModel.DataAnnotations;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// DTO para reordenar as perguntas do questionário: a lista completa de ids na nova ordem.
    /// </summary>
    public class PerguntaAdocaoOrdemDto
    {
        /// <summary>
        /// Ids de <b>todas</b> as perguntas, sem repetir, na ordem em que devem aparecer.
        /// </summary>
        [Required(ErrorMessage = "Informe a nova ordem das perguntas.")]
        [MinLength(1, ErrorMessage = "Informe a nova ordem das perguntas.")]
        public List<int> Ids { get; set; } = [];
    }
}
