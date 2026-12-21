namespace OngAnimais.DTOs
{
    /// <summary>
    /// Resultado do envio de um questionário: o token do link (devolvido só aqui — o banco
    /// guarda apenas o hash) e o prazo. O front monta o link <c>{site}/questionario/{token}</c>.
    /// </summary>
    public class QuestionarioEnviadoDto
    {
        /// <summary>
        /// Identificador do questionário criado.
        /// </summary>
        public int QuestionarioId { get; set; }

        /// <summary>
        /// Token do link para o adotante. Não é possível obtê-lo de novo: para mandar outro
        /// link, reenvie o questionário (o anterior é cancelado).
        /// </summary>
        public string Token { get; set; } = string.Empty;

        /// <summary>
        /// Data em que o link deixa de valer.
        /// </summary>
        public DateTime ExpiraEm { get; set; }
    }
}
