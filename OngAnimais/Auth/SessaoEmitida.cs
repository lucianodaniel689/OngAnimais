namespace OngAnimais.Auth
{
    /// <summary>
    /// Resultado de um login ou de uma renovação de sessão: o token de acesso (JWT, vai no corpo
    /// da resposta) e o token de sessão (vai só no cookie HttpOnly, nunca no corpo).
    /// </summary>
    /// <param name="TokenAcesso">JWT de curta duração para o header <c>Authorization</c>.</param>
    /// <param name="TokenSessao">Token de sessão (em claro — o banco guarda só o hash).</param>
    /// <param name="SessaoExpiraEm">Quando a sessão expira se não for usada (UTC).</param>
    public record SessaoEmitida(string TokenAcesso, string TokenSessao, DateTime SessaoExpiraEm);
}
