using OngAnimais.Enums;

namespace OngAnimais.Models
{
    /// <summary>
    /// Representa a tabela 'questionario_itens' — cada pergunta <b>como foi enviada</b>
    /// (cópia de <see cref="PerguntaAdocaoModel"/> no momento do envio) e a resposta do adotante.
    /// </summary>
    public class QuestionarioItemModel
    {
        /// <summary>
        /// Identificador único do item (chave primária).
        /// </summary>
        public int Id { get; set; }

        /// <summary>
        /// Questionário a que o item pertence. Coluna 'questionario_id'.
        /// </summary>
        public int QuestionarioId { get; set; }

        /// <summary>
        /// Pergunta de origem — nula se ela foi excluída depois do envio. Coluna 'pergunta_id'.
        /// </summary>
        public int? PerguntaId { get; set; }

        /// <summary>
        /// Posição no questionário enviado.
        /// </summary>
        public int Ordem { get; set; }

        /// <summary>
        /// Texto da pergunta no momento do envio.
        /// </summary>
        public string Enunciado { get; set; } = string.Empty;

        /// <summary>
        /// Texto de apoio no momento do envio.
        /// </summary>
        public string? Ajuda { get; set; }

        /// <summary>
        /// Tipo de resposta no momento do envio.
        /// </summary>
        public TipoPergunta Tipo { get; set; }

        /// <summary>
        /// Opções de resposta no momento do envio (tipos de escolha).
        /// </summary>
        public string[] Opcoes { get; set; } = [];

        /// <summary>
        /// Se a resposta era obrigatória no momento do envio.
        /// </summary>
        public bool Obrigatoria { get; set; }

        /// <summary>
        /// Resposta: texto, número (formato invariante), "Sim"/"Nao" ou a opção escolhida.
        /// Nula enquanto não respondido ou se a pergunta opcional ficou em branco.
        /// </summary>
        public string? Resposta { get; set; }

        /// <summary>
        /// Opções marcadas — só em <see cref="TipoPergunta.MultiplaEscolha"/>. Coluna 'resposta_opcoes'.
        /// </summary>
        public string[]? RespostaOpcoes { get; set; }
    }
}
