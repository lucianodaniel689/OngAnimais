using OngAnimais.Enums;

namespace OngAnimais.Models
{
    /// <summary>
    /// Representa a tabela 'questionarios_adocao' — um envio do questionário para uma
    /// candidatura de adoção, respondido pelo adotante por um link com token.
    /// </summary>
    public class QuestionarioAdocaoModel
    {
        /// <summary>
        /// Identificador único do questionário (chave primária).
        /// </summary>
        public int Id { get; set; }

        /// <summary>
        /// Candidatura de adoção a que o questionário pertence. Coluna 'adocao_id'.
        /// </summary>
        public int AdocaoId { get; set; }

        /// <summary>
        /// SHA-256 (hex) do token do link — o token em si nunca é gravado. Coluna 'token_hash'.
        /// </summary>
        public string TokenHash { get; set; } = string.Empty;

        /// <summary>
        /// Status gravado do questionário.
        /// </summary>
        public StatusQuestionario Status { get; set; }

        /// <summary>
        /// Funcionário que enviou (nulo se a conta foi excluída). Coluna 'enviado_por_usuario_id'.
        /// </summary>
        public int? EnviadoPorUsuarioId { get; set; }

        /// <summary>
        /// Nome do funcionário no momento do envio (snapshot). Coluna 'enviado_por_nome'.
        /// </summary>
        public string? EnviadoPorNome { get; set; }

        /// <summary>
        /// Data do envio. Coluna 'enviado_em'.
        /// </summary>
        public DateTime EnviadoEm { get; set; }

        /// <summary>
        /// Data em que o link deixa de valer. Coluna 'expira_em'.
        /// </summary>
        public DateTime ExpiraEm { get; set; }

        /// <summary>
        /// Data da resposta do adotante. Coluna 'respondido_em'.
        /// </summary>
        public DateTime? RespondidoEm { get; set; }

        /// <summary>
        /// Data do cancelamento do link. Coluna 'cancelado_em'.
        /// </summary>
        public DateTime? CanceladoEm { get; set; }

        /// <summary>
        /// Data de criação do registro. Coluna 'created_at'.
        /// </summary>
        public DateTime CreatedAt { get; set; }

        /// <summary>
        /// Data da última atualização. Coluna 'updated_at'.
        /// </summary>
        public DateTime UpdatedAt { get; set; }
    }
}
