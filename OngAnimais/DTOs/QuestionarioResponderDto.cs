using System.ComponentModel.DataAnnotations;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// Respostas enviadas pelo adotante na página pública do questionário.
    /// </summary>
    public class QuestionarioResponderDto : QuestionarioTokenDto
    {
        /// <summary>
        /// Uma resposta por pergunta. Pergunta opcional pode ficar de fora (fica em branco).
        /// </summary>
        [Required(ErrorMessage = "Envie as respostas.")]
        [MaxLength(100, ErrorMessage = "Respostas demais.")]
        public List<QuestionarioResponderItemDto> Respostas { get; set; } = [];
    }
}
