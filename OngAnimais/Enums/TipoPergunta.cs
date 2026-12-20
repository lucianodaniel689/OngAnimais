namespace OngAnimais.Enums
{
    /// <summary>
    /// Tipo de resposta de uma pergunta do questionário de adoção.
    /// Os valores precisam bater com o CHECK das colunas 'tipo' de
    /// 'perguntas_adocao' e 'questionario_itens'.
    /// </summary>
    public enum TipoPergunta
    {
        /// <summary>Texto de uma linha (até 200 caracteres).</summary>
        TextoCurto,

        /// <summary>Texto livre de várias linhas (até 2000 caracteres).</summary>
        TextoLongo,

        /// <summary>Resposta "Sim" ou "Nao".</summary>
        SimNao,

        /// <summary>Uma opção entre as cadastradas.</summary>
        EscolhaUnica,

        /// <summary>Uma ou mais opções entre as cadastradas.</summary>
        MultiplaEscolha,

        /// <summary>Número (inteiro ou decimal).</summary>
        Numero
    }
}
