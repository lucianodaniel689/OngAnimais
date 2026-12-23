using System.ComponentModel.DataAnnotations;
using OngAnimais.Modulos;

namespace OngAnimais.Configurations
{
    /// <summary>
    /// Cria o primeiro administrador quando a API sobe num banco sem nenhum usuário — o caminho
    /// para a primeira entrada no painel em produção, onde o seed de desenvolvimento não roda.
    /// Dados na seção <c>AdminInicial</c> (<c>Nome</c>, <c>Email</c>, <c>Senha</c>), vindos de
    /// variáveis de ambiente (<c>AdminInicial__Email</c>...) — nunca do appsettings versionado.
    /// </summary>
    public static class AdminInicialConfig
    {
        /// <summary>Tamanho mínimo da senha inicial (mais rígido que os 6 do cadastro comum).</summary>
        private const int TamanhoMinimoSenha = 10;

        /// <summary>
        /// Cria o administrador inicial se houver senha configurada e a tabela de usuários estiver
        /// vazia. Email ou senha inválidos só geram um log de erro — não derrubam a API.
        /// </summary>
        /// <param name="app">Aplicação.</param>
        public static async Task UseAdminInicialAsync(this WebApplication app)
        {
            var secao = app.Configuration.GetSection("AdminInicial");
            var nome = secao["Nome"];
            var email = secao["Email"];
            var senha = secao["Senha"];

            // Sem senha = nada a fazer. É o estado normal depois da instalação: o passo a passo
            // (PUBLICACAO.md) manda apagar a senha do .env assim que o admin entra.
            if (string.IsNullOrEmpty(senha))
                return;

            var logger = app.Services.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(AdminInicialConfig));

            if (string.IsNullOrWhiteSpace(email) || !new EmailAddressAttribute().IsValid(email))
            {
                logger.LogError("AdminInicial: email ausente ou inválido — administrador inicial não criado.");
                return;
            }

            if (senha.Length < TamanhoMinimoSenha || senha.Length > 100)
            {
                logger.LogError(
                    "AdminInicial: a senha precisa ter de {Minimo} a 100 caracteres — administrador inicial não criado.",
                    TamanhoMinimoSenha);
                return;
            }

            using var scope = app.Services.CreateScope();
            var modulo = scope.ServiceProvider.GetRequiredService<UsuarioModulo>();

            try
            {
                var id = await modulo.CriarAdminInicialAsync(
                    string.IsNullOrWhiteSpace(nome) ? "Administrador" : nome, email, senha);

                // Sem o email no log (LGPD: logs e telemetria nunca levam dado pessoal).
                if (id is not null)
                    logger.LogWarning(
                        "AdminInicial: primeiro administrador criado (id {Id}). Troque a senha em \"Meu perfil\" " +
                        "e apague AdminInicial__Senha do .env.", id);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "AdminInicial: falha ao criar o administrador inicial.");
            }
        }
    }
}
