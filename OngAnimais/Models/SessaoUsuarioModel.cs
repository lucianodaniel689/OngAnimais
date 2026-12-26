namespace OngAnimais.Models
{
    /// <summary>
    /// Sessão de um funcionário (tabela <c>sessoes_usuario</c>): permite renovar o token de
    /// acesso sem pedir a senha de novo. O token em si fica só no cookie do navegador — o banco
    /// guarda o hash.
    /// </summary>
    public class SessaoUsuarioModel
    {
        /// <summary>Identificador da sessão.</summary>
        public int Id { get; set; }

        /// <summary>Funcionário dono da sessão.</summary>
        public int UsuarioId { get; set; }

        /// <summary>SHA-256 (hex) do token de sessão.</summary>
        public string TokenHash { get; set; } = string.Empty;

        /// <summary>Quando a sessão deixa de valer (avança a cada uso).</summary>
        public DateTime ExpiraEm { get; set; }

        /// <summary>Último uso da sessão (login ou renovação).</summary>
        public DateTime UltimoUsoEm { get; set; }

        /// <summary>Data de criação (login).</summary>
        public DateTime CreatedAt { get; set; }

        /// <summary>Data da última atualização.</summary>
        public DateTime UpdatedAt { get; set; }
    }
}
