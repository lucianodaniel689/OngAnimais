using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using Dapper;
using OngAnimais.Auth;
using OngAnimais.Data;
using OngAnimais.Models;

namespace OngAnimais.Modulos
{
    /// <summary>
    /// Sessões dos funcionários ("continuar conectado"). O JWT dura poucos minutos
    /// (<c>JwtSettings:ExpirationInMinutes</c>); a sessão, guardada num cookie HttpOnly, vale
    /// <c>JwtSettings:DiasSessao</c> dias desde o último uso e troca-se por um JWT novo em
    /// <see cref="RenovarAsync"/> — sem pedir a senha de novo.
    /// </summary>
    /// <remarks>
    /// A renovação relê a conta no banco: conta desativada ou excluída não renova, e o perfil
    /// (Admin/Comum) do JWT novo é o atual. O banco guarda só o SHA-256 do token.
    /// </remarks>
    public class SessaoModulo
    {
        private readonly DbConnectionFactory _dbFactory;
        private readonly JwtTokenService _jwtTokenService;
        private readonly JwtSettings _jwtSettings;

        /// <summary>
        /// Inicializa o módulo com as dependências necessárias.
        /// </summary>
        /// <param name="dbFactory">Fábrica de conexão com o banco.</param>
        /// <param name="jwtTokenService">Serviço de geração de tokens JWT.</param>
        /// <param name="jwtSettings">Configurações do JWT (inclui a duração da sessão).</param>
        public SessaoModulo(DbConnectionFactory dbFactory, JwtTokenService jwtTokenService, JwtSettings jwtSettings)
        {
            _dbFactory = dbFactory;
            _jwtTokenService = jwtTokenService;
            _jwtSettings = jwtSettings;
        }

        /// <summary>
        /// Abre uma sessão para o funcionário que acabou de entrar com email e senha.
        /// Aproveita para apagar as sessões vencidas dele.
        /// </summary>
        /// <param name="usuario">Funcionário autenticado (id, nome, email e perfil).</param>
        /// <returns>JWT + token de sessão.</returns>
        public async Task<SessaoEmitida> CriarAsync(UsuarioModel usuario)
        {
            using var connection = _dbFactory.CreateConnection();
            var tokenSessao = GerarToken();

            const string sql = @"
                DELETE FROM sessoes_usuario WHERE usuario_id = @UsuarioId AND expira_em <= NOW();

                INSERT INTO sessoes_usuario (usuario_id, token_hash, expira_em, ultimo_uso_em, created_at, updated_at)
                VALUES (@UsuarioId, @Hash, NOW() + make_interval(days => @Dias), NOW(), NOW(), NOW());";

            await connection.ExecuteAsync(sql, new
            {
                UsuarioId = usuario.Id,
                Hash = CalcularHash(tokenSessao),
                Dias = _jwtSettings.DiasSessao
            });

            return Emitir(usuario, tokenSessao);
        }

        /// <summary>
        /// Troca um token de sessão válido por um JWT novo e adia a expiração da sessão
        /// (conta a partir de agora). O token de sessão continua o mesmo — várias abas do painel
        /// renovam ao mesmo tempo sem derrubar umas às outras.
        /// </summary>
        /// <param name="tokenSessao">Token lido do cookie (pode faltar).</param>
        /// <returns>JWT + o mesmo token de sessão, ou <c>null</c> se a sessão não existe, venceu
        /// ou a conta foi desativada (nesse caso a sessão é apagada).</returns>
        public async Task<SessaoEmitida?> RenovarAsync(string? tokenSessao)
        {
            if (string.IsNullOrWhiteSpace(tokenSessao))
                return null;

            using var connection = _dbFactory.CreateConnection();
            var hash = CalcularHash(tokenSessao);

            // Um comando só: valida a sessão e a conta e adia a expiração
            const string sql = @"
                UPDATE sessoes_usuario s
                SET expira_em = NOW() + make_interval(days => @Dias), ultimo_uso_em = NOW(), updated_at = NOW()
                FROM usuarios u
                WHERE s.token_hash = @Hash
                  AND s.expira_em > NOW()
                  AND u.id = s.usuario_id
                  AND u.ativo = TRUE
                RETURNING u.id, u.nome, u.email, u.perfil";

            var usuario = await connection.QueryFirstOrDefaultAsync<UsuarioModel>(
                sql, new { Hash = hash, Dias = _jwtSettings.DiasSessao });

            if (usuario is null)
            {
                // Vencida ou de conta desativada: não serve mais para nada
                await connection.ExecuteAsync("DELETE FROM sessoes_usuario WHERE token_hash = @Hash", new { Hash = hash });
                return null;
            }

            return Emitir(usuario, tokenSessao);
        }

        /// <summary>
        /// Encerra a sessão do token informado (botão "Sair"). Sem token, não faz nada.
        /// </summary>
        /// <param name="tokenSessao">Token lido do cookie.</param>
        public async Task EncerrarAsync(string? tokenSessao)
        {
            if (string.IsNullOrWhiteSpace(tokenSessao))
                return;

            using var connection = _dbFactory.CreateConnection();
            await connection.ExecuteAsync(
                "DELETE FROM sessoes_usuario WHERE token_hash = @Hash", new { Hash = CalcularHash(tokenSessao) });
        }

        /// <summary>
        /// Encerra todas as sessões de um funcionário — usado quando a senha muda (reset pelo
        /// admin ou troca pelo próprio) e quando a conta é desativada.
        /// </summary>
        /// <param name="usuarioId">Funcionário.</param>
        /// <param name="exceto">Token de sessão a manter (a de quem trocou a própria senha).</param>
        public async Task EncerrarTodasAsync(int usuarioId, string? exceto = null)
        {
            using var connection = _dbFactory.CreateConnection();
            await connection.ExecuteAsync(
                "DELETE FROM sessoes_usuario WHERE usuario_id = @UsuarioId AND token_hash <> @Exceto",
                new
                {
                    UsuarioId = usuarioId,
                    // Sem exceção: um hash que nunca existe (SHA-256 em hex não tem "-")
                    Exceto = string.IsNullOrWhiteSpace(exceto) ? "-" : CalcularHash(exceto)
                });
        }

        /// <summary>
        /// Monta o JWT com os dados atuais da conta.
        /// </summary>
        private SessaoEmitida Emitir(UsuarioModel usuario, string tokenSessao) => new(
            _jwtTokenService.GerarToken(usuario.Id, usuario.Email, usuario.Nome, usuario.Perfil.ToString()),
            tokenSessao,
            DateTime.UtcNow.AddDays(_jwtSettings.DiasSessao));

        /// <summary>
        /// Token de sessão: 32 bytes aleatórios (256 bits) em base64url.
        /// </summary>
        private static string GerarToken() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));

        /// <summary>
        /// SHA-256 (hex minúsculo) do token — é o que fica no banco.
        /// </summary>
        private static string CalcularHash(string token) =>
            Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    }
}
