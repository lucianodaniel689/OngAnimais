using OngAnimais.Enums;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// Uma pergunta na página pública do questionário (sem resposta).
    /// </summary>
    public class QuestionarioPerguntaPublicaDto
    {
        /// <summary>
        /// Identificador do item — é ele que volta em <see cref="QuestionarioResponderItemDto.ItemId"/>.
        /// </summary>
        public int Id { get; set; }

        /// <summary>
        /// Texto da pergunta.
        /// </summary>
        public string Enunciado { get; set; } = string.Empty;

        /// <summary>
        /// Texto de apoio (opcional).
        /// </summary>
        public string? Ajuda { get; set; }

        /// <summary>
        /// Tipo de resposta esperada.
        /// </summary>
        public TipoPergunta Tipo { get; set; }

        /// <summary>
        /// Opções (tipos de escolha).
        /// </summary>
        public string[] Opcoes { get; set; } = [];

        /// <summary>
        /// Se a resposta é obrigatória.
        /// </summary>
        public bool Obrigatoria { get; set; }
    }
}
