using OngAnimais.Enums;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// Uma pergunta do questionário enviado (cópia do momento do envio) e a resposta.
    /// </summary>
    public class QuestionarioItemRespostaDto
    {
        /// <summary>
        /// Identificador do item.
        /// </summary>
        public int Id { get; set; }

        /// <summary>
        /// Posição no questionário.
        /// </summary>
        public int Ordem { get; set; }

        /// <summary>
        /// Texto da pergunta como foi enviado.
        /// </summary>
        public string Enunciado { get; set; } = string.Empty;

        /// <summary>
        /// Texto de apoio como foi enviado.
        /// </summary>
        public string? Ajuda { get; set; }

        /// <summary>
        /// Tipo de resposta.
        /// </summary>
        public TipoPergunta Tipo { get; set; }

        /// <summary>
        /// Opções oferecidas (tipos de escolha).
        /// </summary>
        public string[] Opcoes { get; set; } = [];

        /// <summary>
        /// Se a resposta era obrigatória.
        /// </summary>
        public bool Obrigatoria { get; set; }

        /// <summary>
        /// Resposta: texto, número, "Sim"/"Nao" ou a opção escolhida. Nula se não respondida.
        /// </summary>
        public string? Resposta { get; set; }

        /// <summary>
        /// Opções marcadas (só em <c>MultiplaEscolha</c>).
        /// </summary>
        public string[]? RespostaOpcoes { get; set; }
    }
}
