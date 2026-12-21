namespace OngAnimais.Enums
{
    /// <summary>
    /// Situação do questionário de uma candidatura, como a equipe vê: o status gravado do
    /// último envio + <see cref="NaoEnviado"/> (nenhum envio) e <see cref="Expirado"/>
    /// (enviado, mas o prazo do link venceu sem resposta).
    /// </summary>
    public enum SituacaoQuestionario
    {
        /// <summary>Nenhum questionário foi enviado para a candidatura.</summary>
        NaoEnviado,

        /// <summary>Link enviado e ainda válido, aguardando resposta.</summary>
        Enviado,

        /// <summary>Adotante respondeu.</summary>
        Respondido,

        /// <summary>Link enviado, mas venceu sem resposta.</summary>
        Expirado,

        /// <summary>Último link foi cancelado (manualmente ou com a candidatura encerrada).</summary>
        Cancelado
    }
}
