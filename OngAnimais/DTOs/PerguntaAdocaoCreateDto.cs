using System.ComponentModel.DataAnnotations;
using OngAnimais.Enums;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// DTO para cadastrar uma pergunta do questionário de adoção. A pergunta nova entra
    /// ativa e no fim da lista.
    /// </summary>
    public class PerguntaAdocaoCreateDto
    {
        /// <summary>
        /// Texto da pergunta.
        /// </summary>
        [Required(ErrorMessage = "O enunciado é obrigatório.")]
        [StringLength(300, ErrorMessage = "O enunciado deve ter no máximo 300 caracteres.")]
        public string Enunciado { get; set; } = string.Empty;

        /// <summary>
        /// Texto de apoio exibido abaixo da pergunta (opcional).
        /// </summary>
        [StringLength(500, ErrorMessage = "O texto de ajuda deve ter no máximo 500 caracteres.")]
        public string? Ajuda { get; set; }

        /// <summary>
        /// Tipo de resposta esperada.
        /// </summary>
        [Required(ErrorMessage = "O tipo da pergunta é obrigatório.")]
        public TipoPergunta? Tipo { get; set; }

        /// <summary>
        /// Opções de resposta — obrigatórias (2 a 20) nos tipos <c>EscolhaUnica</c> e
        /// <c>MultiplaEscolha</c>; ignoradas nos demais. Cada opção com até 150 caracteres.
        /// </summary>
        [MaxLength(20, ErrorMessage = "Uma pergunta pode ter no máximo 20 opções.")]
        public List<string>? Opcoes { get; set; }

        /// <summary>
        /// Se a resposta é obrigatória.
        /// </summary>
        [Required(ErrorMessage = "Informe se a pergunta é obrigatória.")]
        public bool? Obrigatoria { get; set; }
    }
}
