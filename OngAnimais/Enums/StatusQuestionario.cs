namespace OngAnimais.Enums
{
    /// <summary>
    /// Status gravado de um questionário enviado (coluna 'questionarios_adocao.status').
    /// "Expirado" não é gravado — é derivado de <c>Enviado</c> com <c>expira_em</c> vencido
    /// (ver <see cref="SituacaoQuestionario"/>).
    /// </summary>
    public enum StatusQuestionario
    {
        /// <summary>Link enviado, aguardando a resposta do adotante.</summary>
        Enviado,

        /// <summary>Adotante respondeu — as respostas ficam travadas.</summary>
        Respondido,

        /// <summary>Link invalidado (reenvio, cancelamento manual ou candidatura encerrada).</summary>
        Cancelado
    }
}
