using System.ComponentModel.DataAnnotations;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// A resposta de uma pergunta. Use <see cref="Valor"/> em todos os tipos, exceto
    /// <c>MultiplaEscolha</c>, que usa <see cref="Valores"/>.
    /// </summary>
    public class QuestionarioResponderItemDto
    {
        /// <summary>
        /// Id do item (<see cref="QuestionarioPerguntaPublicaDto.Id"/>).
        /// </summary>
        [Range(1, int.MaxValue, ErrorMessage = "Pergunta inválida.")]
        public int ItemId { get; set; }

        /// <summary>
        /// Texto, número, "Sim"/"Nao" ou a opção escolhida.
        /// </summary>
        [StringLength(2000, ErrorMessage = "Resposta muito longa (máximo de 2000 caracteres).")]
        public string? Valor { get; set; }

        /// <summary>
        /// Opções marcadas (só em <c>MultiplaEscolha</c>).
        /// </summary>
        [MaxLength(20, ErrorMessage = "Opções demais.")]
        public List<string>? Valores { get; set; }
    }
}
