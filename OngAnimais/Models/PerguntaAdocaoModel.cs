using OngAnimais.Enums;

namespace OngAnimais.Models
{
    /// <summary>
    /// Representa a tabela 'perguntas_adocao' — as perguntas que o Admin cadastra para o
    /// questionário enviado aos adotantes.
    /// </summary>
    public class PerguntaAdocaoModel
    {
        /// <summary>
        /// Identificador único da pergunta (chave primária).
        /// </summary>
        public int Id { get; set; }

        /// <summary>
        /// Texto da pergunta.
        /// </summary>
        public string Enunciado { get; set; } = string.Empty;

        /// <summary>
        /// Texto de apoio exibido abaixo da pergunta (opcional).
        /// </summary>
        public string? Ajuda { get; set; }

        /// <summary>
        /// Tipo de resposta esperada.
        /// </summary>
        public TipoPergunta Tipo { get; set; }

        /// <summary>
        /// Opções de resposta — preenchidas só nos tipos de escolha.
        /// Mapeado para a coluna 'opcoes' (VARCHAR[]).
        /// </summary>
        public string[] Opcoes { get; set; } = [];

        /// <summary>
        /// Se a resposta é obrigatória.
        /// </summary>
        public bool Obrigatoria { get; set; }

        /// <summary>
        /// Posição da pergunta no questionário (crescente).
        /// </summary>
        public int Ordem { get; set; }

        /// <summary>
        /// Pergunta inativa não entra nos próximos envios (os já enviados não mudam).
        /// </summary>
        public bool Ativa { get; set; }

        /// <summary>
        /// Data de criação do registro. Mapeado para a coluna 'created_at'.
        /// </summary>
        public DateTime CreatedAt { get; set; }

        /// <summary>
        /// Data da última atualização. Mapeado para a coluna 'updated_at'.
        /// </summary>
        public DateTime UpdatedAt { get; set; }
    }
}
