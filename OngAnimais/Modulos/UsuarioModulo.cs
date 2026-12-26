using Dapper;
using OngAnimais.Auth;
using OngAnimais.Common.Auditoria;
using OngAnimais.Common.Exceptions;
using OngAnimais.Common.Paginacao;
using OngAnimais.Data;
using OngAnimais.DTOs;
using OngAnimais.Enums;
using OngAnimais.Models;

namespace OngAnimais.Modulos
{
    /// <summary>
    /// Módulo responsável pela regra de negócio e acesso a dados da entidade Usuário.
    /// </summary>
    public class UsuarioModulo
    {
        private readonly DbConnectionFactory _dbFactory;
        private readonly AuditoriaModulo _auditoria;
        private readonly SessaoModulo _sessoes;

        /// <summary>
        /// Colunas permitidas para ordenação (nome amigável → coluna real).
        /// </summary>
        private static readonly Dictionary<string, string> ColunasOrdenacao = new(StringComparer.OrdinalIgnoreCase)
        {
            ["nome"] = "nome",
            ["email"] = "email",
            ["dataCriacao"] = "created_at"
        };

        /// <summary>
        /// Inicializa o módulo com as dependências necessárias.
        /// </summary>
        /// <param name="dbFactory">Fábrica de conexão com o banco.</param>
        /// <param name="auditoria">Módulo de auditoria (gestão de contas e eventos de login).</param>
        /// <param name="sessoes">Sessões dos funcionários (abertas no login, encerradas quando a senha muda).</param>
        public UsuarioModulo(DbConnectionFactory dbFactory, AuditoriaModulo auditoria, SessaoModulo sessoes)
        {
            _dbFactory = dbFactory;
            _auditoria = auditoria;
            _sessoes = sessoes;
        }

        /// <summary>
        /// Registra um novo usuário no sistema.
        /// </summary>
        /// <param name="dto">Dados de registro do usuário.</param>
        /// <returns>Dados do usuário criado.</returns>
        public async Task<UsuarioRespostaDto> RegistrarAsync(UsuarioRegistroDto dto)
        {
            using var connection = _dbFactory.CreateConnection();
            var email = NormalizarEmail(dto.Email);

            // Verificar se o email já está em uso (sem diferenciar maiúsculas)
            var emailExiste = await connection.QueryFirstOrDefaultAsync<int>(
                "SELECT COUNT(1) FROM usuarios WHERE LOWER(email) = @Email",
                new { Email = email });

            if (emailExiste > 0)
                throw new RegraDeNegocioException("Já existe um usuário cadastrado com este email.");

            // Gerar hash da senha
            var senhaHash = BCrypt.Net.BCrypt.HashPassword(dto.Senha);

            // Inserir usuário no banco
            const string sql = @"
                INSERT INTO usuarios (nome, email, senha_hash, perfil, ativo, created_at, updated_at)
                VALUES (@Nome, @Email, @SenhaHash, @Perfil, TRUE, NOW(), NOW())
                RETURNING id, nome, email, perfil, ativo, created_at";

            var usuario = await connection.QueryFirstAsync<UsuarioModel>(sql, new
            {
                dto.Nome,
                Email = email,
                SenhaHash = senhaHash,
                Perfil = dto.Perfil!.Value.ToString()
            });

            await _auditoria.RegistrarSeguroAsync(
                CategoriaAuditoria.Usuario, AcoesAuditoria.FuncionarioCriado, usuario.Id,
                $"Nome: {usuario.Nome}; email: {usuario.Email}; perfil: {usuario.Perfil}");

            return MapearParaResposta(usuario);
        }

        /// <summary>
        /// Cria o primeiro administrador num banco recém-instalado — só se a tabela de usuários
        /// estiver vazia (produção não roda o seed de desenvolvimento, e sem nenhum Admin ninguém
        /// entraria no painel). Chamado na subida da API por <c>AdminInicialConfig</c>; com
        /// qualquer usuário já cadastrado não faz nada, então é seguro deixar configurado.
        /// </summary>
        /// <param name="nome">Nome do administrador.</param>
        /// <param name="email">Email de login.</param>
        /// <param name="senha">Senha inicial (trocar depois em "Meu perfil").</param>
        /// <returns>Id do administrador criado, ou <c>null</c> se já havia usuários.</returns>
        public async Task<int?> CriarAdminInicialAsync(string nome, string email, string senha)
        {
            using var connection = _dbFactory.CreateConnection();

            // Um comando só (INSERT ... WHERE NOT EXISTS): duas instâncias subindo juntas não
            // criam dois administradores.
            const string sql = @"
                INSERT INTO usuarios (nome, email, senha_hash, perfil, ativo, created_at, updated_at)
                SELECT @Nome, @Email, @SenhaHash, @Perfil, TRUE, NOW(), NOW()
                WHERE NOT EXISTS (SELECT 1 FROM usuarios)
                RETURNING id";

            var id = await connection.QueryFirstOrDefaultAsync<int?>(sql, new
            {
                Nome = nome.Trim(),
                Email = NormalizarEmail(email),
                SenhaHash = BCrypt.Net.BCrypt.HashPassword(senha),
                Perfil = PerfilUsuario.Admin.ToString()
            });

            if (id is not null)
            {
                await _auditoria.RegistrarSeguroAsync(
                    CategoriaAuditoria.Usuario, AcoesAuditoria.AdminInicialCriado, id,
                    "Primeiro administrador criado na instalação (configuração AdminInicial).",
                    usuarioNome: "Instalação");
            }

            return id;
        }

        /// <summary>
        /// Realiza o login do usuário e abre uma sessão ("continuar conectado").
        /// </summary>
        /// <param name="dto">Dados de login do usuário.</param>
        /// <returns>JWT + token de sessão (o controller põe este no cookie).</returns>
        public async Task<SessaoEmitida> LoginAsync(UsuarioLoginDto dto)
        {
            using var connection = _dbFactory.CreateConnection();

            // Sem diferenciar maiúsculas: o teclado do celular costuma pôr a 1ª letra maiúscula
            const string sql = @"
                SELECT id, nome, email, senha_hash, perfil, ativo
                FROM usuarios
                WHERE LOWER(email) = @Email
                ORDER BY id
                LIMIT 1";
            var usuario = await connection.QueryFirstOrDefaultAsync<UsuarioModel>(sql, new { Email = NormalizarEmail(dto.Email) });

            // Eventos de segurança gravados de forma tolerante (RegistrarSeguroAsync):
            // uma falha na auditoria não pode impedir (nem causar) um login.
            if (usuario is null)
            {
                await _auditoria.RegistrarSeguroAsync(
                    CategoriaAuditoria.Seguranca, AcoesAuditoria.LoginFalhou,
                    detalhes: $"Email: {dto.Email} (não cadastrado)");
                throw new CredenciaisInvalidasException("Email ou senha inválidos.");
            }

            if (!usuario.Ativo)
            {
                await _auditoria.RegistrarSeguroAsync(
                    CategoriaAuditoria.Seguranca, AcoesAuditoria.LoginContaInativa,
                    detalhes: $"Email: {dto.Email}",
                    usuarioId: usuario.Id, usuarioNome: usuario.Nome);
                throw new CredenciaisInvalidasException("Usuário inativo. Entre em contato com o administrador.");
            }

            // Verificar senha
            if (!BCrypt.Net.BCrypt.Verify(dto.Senha, usuario.SenhaHash))
            {
                await _auditoria.RegistrarSeguroAsync(
                    CategoriaAuditoria.Seguranca, AcoesAuditoria.LoginFalhou,
                    detalhes: $"Email: {dto.Email} (senha incorreta)",
                    usuarioId: usuario.Id, usuarioNome: usuario.Nome);
                throw new CredenciaisInvalidasException("Email ou senha inválidos.");
            }

            await _auditoria.RegistrarSeguroAsync(
                CategoriaAuditoria.Seguranca, AcoesAuditoria.LoginSucesso,
                detalhes: $"Email: {dto.Email}",
                usuarioId: usuario.Id, usuarioNome: usuario.Nome);

            // JWT (o perfil vira o claim de role) + sessão para renovar sem pedir a senha
            return await _sessoes.CriarAsync(usuario);
        }

        /// <summary>
        /// Lista os usuários de forma paginada, com busca e ordenação.
        /// </summary>
        /// <param name="filtro">Filtros, paginação e ordenação.</param>
        /// <returns>Página de usuários com metadados de paginação.</returns>
        public async Task<ResultadoPaginado<UsuarioRespostaDto>> ListarPaginadoAsync(UsuarioFiltroDto filtro)
        {
            using var connection = _dbFactory.CreateConnection();

            var condicoes = new List<string>();
            var parametros = new DynamicParameters();

            if (!string.IsNullOrWhiteSpace(filtro.Busca))
            {
                condicoes.Add("(nome ILIKE @Busca OR email ILIKE @Busca)");
                parametros.Add("Busca", $"%{filtro.Busca.Trim()}%");
            }
            if (filtro.Ativo is not null)
            {
                condicoes.Add("ativo = @Ativo");
                parametros.Add("Ativo", filtro.Ativo);
            }

            var where = condicoes.Count > 0 ? "WHERE " + string.Join(" AND ", condicoes) : string.Empty;
            var coluna = OrdenacaoHelper.ResolverColuna(filtro.OrdenarPor, ColunasOrdenacao, "nome");
            var direcao = OrdenacaoHelper.ResolverDirecao(filtro.Descendente);

            parametros.Add("Offset", filtro.Offset);
            parametros.Add("TamanhoPagina", filtro.TamanhoPagina);

            var sql = $@"
                SELECT COUNT(*) FROM usuarios {where};

                SELECT id, nome, email, perfil, ativo, created_at
                FROM usuarios
                {where}
                ORDER BY {coluna} {direcao}
                LIMIT @TamanhoPagina OFFSET @Offset;";

            using var multi = await connection.QueryMultipleAsync(sql, parametros);
            var total = await multi.ReadSingleAsync<long>();
            var usuarios = await multi.ReadAsync<UsuarioModel>();

            return new ResultadoPaginado<UsuarioRespostaDto>(
                usuarios.Select(MapearParaResposta), total, filtro.Pagina, filtro.TamanhoPagina);
        }

        /// <summary>
        /// Obtém um usuário pelo seu identificador.
        /// </summary>
        /// <param name="id">ID do usuário.</param>
        /// <returns>Dados do usuário ou null se não encontrado.</returns>
        public async Task<UsuarioRespostaDto?> ObterPorIdAsync(int id)
        {
            using var connection = _dbFactory.CreateConnection();

            const string sql = "SELECT id, nome, email, perfil, ativo, created_at FROM usuarios WHERE id = @Id";
            var usuario = await connection.QueryFirstOrDefaultAsync<UsuarioModel>(sql, new { Id = id });

            return usuario is null ? null : MapearParaResposta(usuario);
        }

        /// <summary>
        /// Atualiza os dados de um usuário existente.
        /// </summary>
        /// <param name="id">ID do usuário a ser atualizado.</param>
        /// <param name="idOperador">ID do admin autenticado que faz a alteração.</param>
        /// <param name="dto">Novos dados do usuário.</param>
        /// <returns>Dados atualizados do usuário ou null se não encontrado.</returns>
        /// <exception cref="RegraDeNegocioException">
        /// Se o operador tentar rebaixar ou desativar a própria conta, ou se a alteração
        /// deixaria a ONG sem nenhum administrador ativo.
        /// </exception>
        public async Task<UsuarioRespostaDto?> AtualizarAsync(int id, int idOperador, UsuarioUpdateDto dto)
        {
            var email = NormalizarEmail(dto.Email);
            var perdeAcessoAdmin = dto.Perfil != PerfilUsuario.Admin || dto.Ativo != true;

            // A tela já impede, mas a regra precisa valer também para quem chama a API direto
            if (id == idOperador && perdeAcessoAdmin)
                throw new RegraDeNegocioException(
                    "Não é possível rebaixar nem desativar a própria conta. Peça a outro administrador.");

            using var connection = _dbFactory.CreateConnection();

            // Verificar se o usuário existe (guarda os dados atuais para a auditoria)
            var usuarioAntes = await connection.QueryFirstOrDefaultAsync<UsuarioModel>(
                "SELECT id, nome, email, perfil, ativo FROM usuarios WHERE id = @Id",
                new { Id = id });

            if (usuarioAntes is null)
                return null;

            if (perdeAcessoAdmin && usuarioAntes.Perfil == PerfilUsuario.Admin && usuarioAntes.Ativo)
                await GarantirOutroAdminAtivoAsync(connection, id);

            // Verificar se o novo email já está em uso por outro usuário (sem diferenciar maiúsculas)
            var emailEmUso = await connection.QueryFirstOrDefaultAsync<int>(
                "SELECT COUNT(1) FROM usuarios WHERE LOWER(email) = @Email AND id != @Id",
                new { Email = email, Id = id });

            if (emailEmUso > 0)
                throw new RegraDeNegocioException("Este email já está em uso por outro usuário.");

            const string sql = @"
                UPDATE usuarios
                SET nome = @Nome, email = @Email, perfil = @Perfil, ativo = @Ativo, updated_at = NOW()
                WHERE id = @Id
                RETURNING id, nome, email, perfil, ativo, created_at";

            var usuario = await connection.QueryFirstAsync<UsuarioModel>(sql, new
            {
                Id = id,
                dto.Nome,
                Email = email,
                Perfil = dto.Perfil!.Value.ToString(),
                dto.Ativo
            });

            // Conta desativada: sai de todos os aparelhos (o JWT em uso vence em minutos)
            if (usuarioAntes.Ativo && !usuario.Ativo)
                await _sessoes.EncerrarTodasAsync(id);

            var detalhes = MontarDetalhesAlteracao(usuarioAntes, usuario);
            if (detalhes is not null)
                await _auditoria.RegistrarSeguroAsync(
                    CategoriaAuditoria.Usuario, AcoesAuditoria.FuncionarioAtualizado, usuario.Id, detalhes);

            return MapearParaResposta(usuario);
        }

        /// <summary>
        /// Descreve o que mudou entre o estado anterior e o novo do usuário
        /// (para a auditoria). Retorna null se nada relevante mudou.
        /// </summary>
        private static string? MontarDetalhesAlteracao(UsuarioModel antes, UsuarioModel depois)
        {
            var mudancas = new List<string>();

            if (antes.Nome != depois.Nome)
                mudancas.Add($"nome: '{antes.Nome}' → '{depois.Nome}'");
            if (antes.Email != depois.Email)
                mudancas.Add($"email: '{antes.Email}' → '{depois.Email}'");
            if (antes.Perfil != depois.Perfil)
                mudancas.Add($"perfil: {antes.Perfil} → {depois.Perfil}");
            if (antes.Ativo != depois.Ativo)
                mudancas.Add(depois.Ativo ? "conta reativada" : "conta desativada");

            return mudancas.Count > 0 ? string.Join("; ", mudancas) : null;
        }

        /// <summary>
        /// Atualiza os dados do próprio usuário autenticado (autoatendimento).
        /// Só altera nome e email — perfil e situação (ativo) são exclusivos da
        /// atualização administrativa (<see cref="AtualizarAsync"/>).
        /// </summary>
        /// <param name="id">ID do usuário (o próprio usuário autenticado).</param>
        /// <param name="dto">Novos dados pessoais.</param>
        /// <returns>Dados atualizados do usuário ou null se não encontrado.</returns>
        public async Task<UsuarioRespostaDto?> AtualizarMeAsync(int id, UsuarioMeUpdateDto dto)
        {
            using var connection = _dbFactory.CreateConnection();
            var email = NormalizarEmail(dto.Email);

            // Verificar se o novo email já está em uso por outro usuário (sem diferenciar maiúsculas)
            var emailEmUso = await connection.QueryFirstOrDefaultAsync<int>(
                "SELECT COUNT(1) FROM usuarios WHERE LOWER(email) = @Email AND id != @Id",
                new { Email = email, Id = id });

            if (emailEmUso > 0)
                throw new RegraDeNegocioException("Este email já está em uso por outro usuário.");

            const string sql = @"
                UPDATE usuarios
                SET nome = @Nome, email = @Email, updated_at = NOW()
                WHERE id = @Id
                RETURNING id, nome, email, perfil, ativo, created_at";

            var usuario = await connection.QueryFirstOrDefaultAsync<UsuarioModel>(sql, new
            {
                Id = id,
                dto.Nome,
                Email = email
            });

            return usuario is null ? null : MapearParaResposta(usuario);
        }

        /// <summary>
        /// Altera a senha do próprio usuário, exigindo a senha atual como confirmação.
        /// </summary>
        /// <param name="id">ID do usuário (o próprio usuário autenticado).</param>
        /// <param name="dto">Senha atual e nova senha.</param>
        /// <param name="tokenSessaoAtual">Sessão de quem está trocando (continua valendo; as
        /// outras — outros aparelhos — são encerradas).</param>
        /// <returns>True se a senha foi alterada, false se o usuário não foi encontrado.</returns>
        public async Task<bool> AlterarSenhaAsync(int id, UsuarioSenhaDto dto, string? tokenSessaoAtual)
        {
            using var connection = _dbFactory.CreateConnection();

            var senhaHashAtual = await connection.QueryFirstOrDefaultAsync<string>(
                "SELECT senha_hash FROM usuarios WHERE id = @Id", new { Id = id });

            if (senhaHashAtual is null)
                return false;

            if (!BCrypt.Net.BCrypt.Verify(dto.SenhaAtual, senhaHashAtual))
                throw new RegraDeNegocioException("Senha atual incorreta.");

            var novoHash = BCrypt.Net.BCrypt.HashPassword(dto.NovaSenha);
            await connection.ExecuteAsync(
                "UPDATE usuarios SET senha_hash = @Hash, updated_at = NOW() WHERE id = @Id",
                new { Hash = novoHash, Id = id });

            await _sessoes.EncerrarTodasAsync(id, exceto: tokenSessaoAtual);

            await _auditoria.RegistrarSeguroAsync(
                CategoriaAuditoria.Usuario, AcoesAuditoria.SenhaAlterada, id);

            return true;
        }

        /// <summary>
        /// Reseta a senha de um funcionário (operação administrativa, sem exigir a senha
        /// atual — cenário de senha esquecida). A identidade de quem opera é garantida
        /// pelo perfil Admin no controller; o evento fica registrado na auditoria.
        /// </summary>
        /// <param name="id">ID do funcionário que terá a senha resetada.</param>
        /// <param name="idOperador">ID do admin autenticado que executa o reset.</param>
        /// <param name="dto">Nova senha.</param>
        /// <returns>True se a senha foi resetada, false se o usuário não foi encontrado.</returns>
        /// <exception cref="RegraDeNegocioException">Se o operador tentar resetar a própria senha.</exception>
        public async Task<bool> ResetarSenhaAsync(int id, int idOperador, UsuarioResetSenhaDto dto)
        {
            // Sem a senha atual, o reset da própria conta contornaria a confirmação de AlterarSenhaAsync
            // (ex.: token de admin roubado) — a própria senha só muda pelo fluxo /me/senha.
            if (id == idOperador)
                throw new RegraDeNegocioException(
                    "Não é possível resetar a própria senha. Use a troca de senha em \"Meu perfil\".");

            using var connection = _dbFactory.CreateConnection();

            var novoHash = BCrypt.Net.BCrypt.HashPassword(dto.NovaSenha);

            // RETURNING identifica o alvo para a auditoria (quem operou vem do contexto)
            const string sql = @"
                UPDATE usuarios
                SET senha_hash = @Hash, updated_at = NOW()
                WHERE id = @Id
                RETURNING nome, email";
            var usuario = await connection.QueryFirstOrDefaultAsync<UsuarioModel>(sql, new { Hash = novoHash, Id = id });

            if (usuario is null)
                return false;

            // Quem tinha a senha antiga (ou um aparelho esquecido logado) sai
            await _sessoes.EncerrarTodasAsync(id);

            await _auditoria.RegistrarSeguroAsync(
                CategoriaAuditoria.Usuario, AcoesAuditoria.SenhaResetada, id,
                $"Senha resetada para o funcionário '{usuario.Nome}' ({usuario.Email})");

            return true;
        }

        /// <summary>
        /// Exclui um usuário do sistema.
        /// </summary>
        /// <param name="id">ID do usuário a ser excluído.</param>
        /// <param name="idOperador">ID do admin autenticado que faz a exclusão.</param>
        /// <returns>True se o usuário foi excluído, false se não encontrado.</returns>
        /// <exception cref="RegraDeNegocioException">
        /// Se o operador tentar excluir a própria conta, ou se a exclusão deixaria a ONG
        /// sem nenhum administrador ativo.
        /// </exception>
        public async Task<bool> ExcluirAsync(int id, int idOperador)
        {
            if (id == idOperador)
                throw new RegraDeNegocioException(
                    "Não é possível excluir a própria conta. Peça a outro administrador.");

            using var connection = _dbFactory.CreateConnection();

            var alvo = await connection.QueryFirstOrDefaultAsync<UsuarioModel>(
                "SELECT id, perfil, ativo FROM usuarios WHERE id = @Id", new { Id = id });

            if (alvo is null)
                return false;

            if (alvo.Perfil == PerfilUsuario.Admin && alvo.Ativo)
                await GarantirOutroAdminAtivoAsync(connection, id);

            // RETURNING preserva nome/email para a auditoria (snapshot pós-exclusão)
            const string sql = "DELETE FROM usuarios WHERE id = @Id RETURNING nome, email";
            var excluido = await connection.QueryFirstOrDefaultAsync<UsuarioModel>(sql, new { Id = id });

            if (excluido is null)
                return false;

            await _auditoria.RegistrarSeguroAsync(
                CategoriaAuditoria.Usuario, AcoesAuditoria.FuncionarioExcluido, id,
                $"Nome: {excluido.Nome}; email: {excluido.Email}");

            return true;
        }

        /// <summary>
        /// Garante que, sem o usuário informado, ainda reste ao menos um administrador
        /// ativo — a ONG nunca pode ficar sem ninguém para gerir as contas.
        /// </summary>
        /// <exception cref="RegraDeNegocioException">Se o usuário for o último administrador ativo.</exception>
        private static async Task GarantirOutroAdminAtivoAsync(System.Data.IDbConnection connection, int id)
        {
            var outrosAdmins = await connection.ExecuteScalarAsync<long>(
                "SELECT COUNT(*) FROM usuarios WHERE perfil = @Admin AND ativo = TRUE AND id != @Id",
                new { Admin = PerfilUsuario.Admin.ToString(), Id = id });

            if (outrosAdmins == 0)
                throw new RegraDeNegocioException(
                    "Este é o único administrador ativo. Promova outro funcionário a administrador antes.");
        }

        /// <summary>
        /// Padroniza o email para gravar e comparar: sem espaços nas pontas e em minúsculas
        /// (o mesmo endereço com maiúsculas diferentes é a mesma caixa de entrada).
        /// </summary>
        private static string NormalizarEmail(string? email) => (email ?? string.Empty).Trim().ToLowerInvariant();

        /// <summary>
        /// Mapeia um UsuarioModel para UsuarioRespostaDto.
        /// </summary>
        private static UsuarioRespostaDto MapearParaResposta(UsuarioModel usuario)
        {
            return new UsuarioRespostaDto
            {
                Id = usuario.Id,
                Nome = usuario.Nome,
                Email = usuario.Email,
                Perfil = usuario.Perfil,
                Ativo = usuario.Ativo,
                CreatedAt = usuario.CreatedAt
            };
        }
    }
}
