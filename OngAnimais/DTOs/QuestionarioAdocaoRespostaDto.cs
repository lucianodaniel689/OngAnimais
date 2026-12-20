using OngAnimais.Enums;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// DTO do último questionário de uma candidatura, para a ficha da candidatura no painel:
    /// situação, quem enviou, prazos e as perguntas com as respostas.
    /// </summary>
    public class QuestionarioAdocaoRespostaDto
    {
        /// <summary>
        /// Identificador do questionário.
        /// </summary>
        public int Id { get; set; }

        /// <summary>
        /// Candidatura a que o questionário pertence.
        /// </summary>
        public int AdocaoId { get; set; }

        /// <summary>
        /// Situação (inclui <c>Expirado</c>, derivado do prazo).
        /// </summary>
        public SituacaoQuestionario Situacao { get; set; }

        /// <summary>
        /// Nome do funcionário que enviou (snapshot do envio).
        /// </summary>
        public string? EnviadoPorNome { get; set; }

        /// <summary>
        /// Data do envio.
        /// </summary>
        public DateTime EnviadoEm { get; set; }

        /// <summary>
        /// Data em que o link deixa (ou deixou) de valer.
        /// </summary>
        public DateTime ExpiraEm { get; set; }

        /// <summary>
        /// Data da resposta do adotante.
        /// </summary>
        public DateTime? RespondidoEm { get; set; }

        /// <summary>
        /// Data do cancelamento do link.
        /// </summary>
        public DateTime? CanceladoEm { get; set; }

        /// <summary>
        /// Perguntas como foram enviadas, na ordem, com as respostas (nulas até responder).
        /// </summary>
        public List<QuestionarioItemRespostaDto> Itens { get; set; } = [];
    }
}
