namespace OngAnimais.DTOs
{
    /// <summary>
    /// O que a página pública do questionário precisa para se montar. Traz só o primeiro
    /// nome do adotante — nada de email, telefone ou endereço (quem tem o link não precisa
    /// deles, e o link pode ser repassado).
    /// </summary>
    public class QuestionarioPublicoDto
    {
        /// <summary>
        /// Primeiro nome do adotante, para a saudação.
        /// </summary>
        public string PrimeiroNomeAdotante { get; set; } = string.Empty;

        /// <summary>
        /// Nome do animal da candidatura.
        /// </summary>
        public string NomeAnimal { get; set; } = string.Empty;

        /// <summary>
        /// Foto de capa do animal (pública, como no site). Nula se o animal não tem foto.
        /// </summary>
        public string? FotoAnimalUrl { get; set; }

        /// <summary>
        /// Larguras disponíveis da foto (para o <c>srcset</c>).
        /// </summary>
        public int[]? FotoAnimalLarguras { get; set; }

        /// <summary>
        /// Data em que o link deixa de valer.
        /// </summary>
        public DateTime ExpiraEm { get; set; }

        /// <summary>
        /// Perguntas a responder, na ordem.
        /// </summary>
        public List<QuestionarioPerguntaPublicaDto> Perguntas { get; set; } = [];
    }
}
