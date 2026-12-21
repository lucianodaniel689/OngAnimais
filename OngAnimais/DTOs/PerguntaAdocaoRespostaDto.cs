using OngAnimais.Enums;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// DTO de resposta de uma pergunta do questionário de adoção (cadastro do Admin).
    /// </summary>
    public class PerguntaAdocaoRespostaDto
    {
        /// <summary>
        /// Identificador da pergunta.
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
        /// Opções de resposta (vazio fora dos tipos de escolha).
        /// </summary>
        public string[] Opcoes { get; set; } = [];

        /// <summary>
        /// Se a resposta é obrigatória.
        /// </summary>
        public bool Obrigatoria { get; set; }

        /// <summary>
        /// Posição no questionário (crescente).
        /// </summary>
        public int Ordem { get; set; }

        /// <summary>
        /// Se a pergunta entra nos próximos envios.
        /// </summary>
        public bool Ativa { get; set; }

        /// <summary>
        /// Data de cadastro.
        /// </summary>
        public DateTime DataCriacao { get; set; }

        /// <summary>
        /// Data da última alteração.
        /// </summary>
        public DateTime DataAtualizacao { get; set; }
    }
}
