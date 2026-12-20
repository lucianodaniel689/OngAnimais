using System.Buffers.Text;
using System.Data;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Dapper;
using OngAnimais.Common.Auditoria;
using OngAnimais.Common.Exceptions;
using OngAnimais.Data;
using OngAnimais.DTOs;
using OngAnimais.Enums;
using OngAnimais.Models;

namespace OngAnimais.Modulos
{
    /// <summary>
    /// Módulo do questionário de adoção: a equipe envia as perguntas de uma candidatura
    /// (gera um link com token) e o adotante — que não tem login — responde pelo site.
    /// </summary>
    /// <remarks>
    /// <para><b>Token:</b> 32 bytes aleatórios em base64url, devolvidos só no envio. O banco
    /// guarda o SHA-256; a API recebe o token no corpo (nunca na URL), para ele não aparecer
    /// nas rotas registradas pela telemetria.</para>
    /// <para><b>Cópia no envio:</b> as perguntas ativas são copiadas para 'questionario_itens'
    /// — o adotante responde o que recebeu, mesmo que o Admin edite as perguntas depois.</para>
    /// <para><b>LGPD:</b> respostas nunca vão para auditoria, logs ou telemetria — a auditoria
    /// registra só o evento e a contagem.</para>
    /// </remarks>
    public class QuestionarioModulo
    {
        private readonly DbConnectionFactory _dbFactory;
        private readonly AuditoriaModulo _auditoria;
        private readonly ContextoOperador _contexto;
        private readonly int _diasValidade;

        /// <summary>
        /// Status de candidatura que aceitam envio de questionário.
        /// </summary>
        private static readonly StatusAdocao[] StatusQueAceitamEnvio = [StatusAdocao.Pendente, StatusAdocao.Aprovada];

        /// <summary>
        /// Limites de tamanho das respostas de texto e número.
        /// </summary>
        private const int MaximoTextoCurto = 200, MaximoTextoLongo = 2000, MaximoNumero = 20;

        /// <summary>
        /// Valores aceitos em <see cref="TipoPergunta.SimNao"/> (gravados sem acento, como os enums).
        /// </summary>
        private const string Sim = "Sim", Nao = "Nao";

        /// <summary>
        /// Último questionário da candidatura (alias <c>q</c>) — usado com <see cref="SqlSituacao"/>
        /// pelas consultas de adoção. Exige a candidatura com alias <c>a</c>.
        /// </summary>
        internal const string JoinUltimoQuestionario = @"
                LEFT JOIN LATERAL (
                    SELECT qa.status, qa.expira_em FROM questionarios_adocao qa
                    WHERE qa.adocao_id = a.id
                    ORDER BY qa.enviado_em DESC, qa.id DESC
                    LIMIT 1
                ) q ON TRUE";

        /// <summary>
        /// Situação (<see cref="SituacaoQuestionario"/>) a partir do questionário de alias <c>q</c>:
        /// sem questionário → NaoEnviado; enviado com prazo vencido → Expirado; senão o status gravado.
        /// </summary>
        internal const string SqlSituacao = @"
                CASE WHEN q.status IS NULL THEN 'NaoEnviado'
                     WHEN q.status = 'Enviado' AND q.expira_em <= NOW() THEN 'Expirado'
                     ELSE q.status END";

        private const string SqlColunasItem =
            "id, ordem, enunciado, ajuda, tipo, opcoes, obrigatoria, resposta, resposta_opcoes";

        /// <summary>
        /// Inicializa o módulo com as dependências necessárias.
        /// </summary>
        /// <param name="dbFactory">Fábrica de conexão com o banco.</param>
        /// <param name="auditoria">Módulo de auditoria.</param>
        /// <param name="contexto">Funcionário autenticado da requisição (quem enviou).</param>
        /// <param name="configuration">Configuração (<c>Questionario:DiasValidade</c>, padrão 7).</param>
        public QuestionarioModulo(
            DbConnectionFactory dbFactory,
            AuditoriaModulo auditoria,
            ContextoOperador contexto,
            IConfiguration configuration)
        {
            _dbFactory = dbFactory;
            _auditoria = auditoria;
            _contexto = contexto;
            _diasValidade = Math.Clamp(configuration.GetValue("Questionario:DiasValidade", 7), 1, 60);
        }

        // =====================================================================
        // Equipe (funcionário logado)
        // =====================================================================

        /// <summary>
        /// Envia o questionário de uma candidatura: copia as perguntas ativas e gera o token do
        /// link. Um questionário ainda aberto da mesma candidatura é cancelado — o link antigo
        /// para de funcionar.
        /// </summary>
        /// <param name="adocaoId">ID da candidatura.</param>
        /// <returns>Token e prazo do link, ou null se a candidatura não existir.</returns>
        /// <exception cref="RegraDeNegocioException">
        /// Candidatura encerrada ou nenhuma pergunta ativa cadastrada.
        /// </exception>
        public async Task<QuestionarioEnviadoDto?> EnviarAsync(int adocaoId)
        {
            using var connection = _dbFactory.CreateConnection();
            using var transacao = connection.BeginTransaction();
            try
            {
                // FOR UPDATE na candidatura: dois envios simultâneos (ou um envio junto com uma
                // mudança de status) acontecem um depois do outro.
                var statusTexto = await connection.QueryFirstOrDefaultAsync<string>(
                    "SELECT status FROM adocoes WHERE id = @Id FOR UPDATE", new { Id = adocaoId }, transacao);

                if (statusTexto is null)
                {
                    transacao.Rollback();
                    return null;
                }

                if (!StatusQueAceitamEnvio.Contains(Enum.Parse<StatusAdocao>(statusTexto)))
                    throw new RegraDeNegocioException(
                        "Só é possível enviar perguntas para candidaturas pendentes ou aprovadas.");

                var anterioresCancelados = await connection.ExecuteAsync(@"
                    UPDATE questionarios_adocao
                    SET status = 'Cancelado', cancelado_em = NOW(), updated_at = NOW()
                    WHERE adocao_id = @AdocaoId AND status = 'Enviado'",
                    new { AdocaoId = adocaoId }, transacao);

                var token = GerarToken();
                var questionario = await connection.QueryFirstAsync<QuestionarioAdocaoModel>(@"
                    INSERT INTO questionarios_adocao
                        (adocao_id, token_hash, status, enviado_por_usuario_id, enviado_por_nome,
                         enviado_em, expira_em, created_at, updated_at)
                    VALUES
                        (@AdocaoId, @TokenHash, 'Enviado', @UsuarioId, @UsuarioNome,
                         NOW(), NOW() + make_interval(days => @Dias), NOW(), NOW())
                    RETURNING id, expira_em",
                    new
                    {
                        AdocaoId = adocaoId,
                        TokenHash = CalcularHash(token),
                        _contexto.UsuarioId,
                        _contexto.UsuarioNome,
                        Dias = _diasValidade
                    }, transacao);

                // Cópia das perguntas ativas, já numeradas na ordem atual.
                var perguntas = await connection.ExecuteAsync(@"
                    INSERT INTO questionario_itens
                        (questionario_id, pergunta_id, ordem, enunciado, ajuda, tipo, opcoes, obrigatoria, created_at, updated_at)
                    SELECT @QuestionarioId, id, ROW_NUMBER() OVER (ORDER BY ordem, id),
                           enunciado, ajuda, tipo, opcoes, obrigatoria, NOW(), NOW()
                    FROM perguntas_adocao
                    WHERE ativa",
                    new { QuestionarioId = questionario.Id }, transacao);

                if (perguntas == 0)
                    throw new RegraDeNegocioException(
                        "Cadastre pelo menos uma pergunta ativa antes de enviar o questionário.");

                await _auditoria.RegistrarAsync(connection, transacao,
                    CategoriaAuditoria.Adocao, AcoesAuditoria.QuestionarioEnviado, adocaoId,
                    $"{perguntas} pergunta(s); link válido por {_diasValidade} dia(s)" +
                    (anterioresCancelados > 0 ? "; link anterior cancelado" : ""));

                transacao.Commit();

                return new QuestionarioEnviadoDto
                {
                    QuestionarioId = questionario.Id,
                    Token = token,
                    ExpiraEm = questionario.ExpiraEm
                };
            }
            catch
            {
                transacao.Rollback();
                throw;
            }
        }

        /// <summary>
        /// Obtém o último questionário de uma candidatura, com as perguntas e respostas.
        /// </summary>
        /// <param name="adocaoId">ID da candidatura.</param>
        /// <returns>
        /// <c>AdocaoEncontrada</c> = false se a candidatura não existe; <c>Questionario</c> nulo
        /// se ela nunca recebeu questionário.
        /// </returns>
        public async Task<(bool AdocaoEncontrada, QuestionarioAdocaoRespostaDto? Questionario)> ObterUltimoPorAdocaoAsync(int adocaoId)
        {
            using var connection = _dbFactory.CreateConnection();

            var existe = await connection.ExecuteScalarAsync<bool>(
                "SELECT EXISTS (SELECT 1 FROM adocoes WHERE id = @Id)", new { Id = adocaoId });
            if (!existe)
                return (false, null);

            var questionario = await connection.QueryFirstOrDefaultAsync<QuestionarioAdocaoRespostaDto>($@"
                SELECT q.id, q.adocao_id, {SqlSituacao} AS situacao, q.enviado_por_nome,
                       q.enviado_em, q.expira_em, q.respondido_em, q.cancelado_em
                FROM questionarios_adocao q
                WHERE q.adocao_id = @Id
                ORDER BY q.enviado_em DESC, q.id DESC
                LIMIT 1", new { Id = adocaoId });

            if (questionario is null)
                return (true, null);

            questionario.Itens = (await connection.QueryAsync<QuestionarioItemRespostaDto>(
                $"SELECT {SqlColunasItem} FROM questionario_itens WHERE questionario_id = @Id ORDER BY ordem, id",
                new { questionario.Id })).ToList();

            return (true, questionario);
        }

        /// <summary>
        /// Cancela o link do questionário aberto de uma candidatura.
        /// </summary>
        /// <param name="adocaoId">ID da candidatura.</param>
        /// <returns>true se cancelou; null se a candidatura não existir.</returns>
        /// <exception cref="RegraDeNegocioException">Não há questionário aguardando resposta.</exception>
        public async Task<bool?> CancelarAsync(int adocaoId)
        {
            using var connection = _dbFactory.CreateConnection();
            using var transacao = connection.BeginTransaction();
            try
            {
                var existe = await connection.ExecuteScalarAsync<bool>(
                    "SELECT EXISTS (SELECT 1 FROM adocoes WHERE id = @Id)", new { Id = adocaoId }, transacao);
                if (!existe)
                {
                    transacao.Rollback();
                    return null;
                }

                var cancelados = await connection.ExecuteAsync(@"
                    UPDATE questionarios_adocao
                    SET status = 'Cancelado', cancelado_em = NOW(), updated_at = NOW()
                    WHERE adocao_id = @AdocaoId AND status = 'Enviado'",
                    new { AdocaoId = adocaoId }, transacao);

                if (cancelados == 0)
                    throw new RegraDeNegocioException("Não há questionário aguardando resposta nesta candidatura.");

                await _auditoria.RegistrarAsync(connection, transacao,
                    CategoriaAuditoria.Adocao, AcoesAuditoria.QuestionarioCancelado, adocaoId,
                    "Link do questionário cancelado pela equipe.");

                transacao.Commit();
                return true;
            }
            catch
            {
                transacao.Rollback();
                throw;
            }
        }

        /// <summary>
        /// Cancela os questionários abertos das candidaturas encerradas (recusadas, canceladas
        /// ou concluídas) de um animal, dentro da transação do chamador. Chamado pelo
        /// <see cref="AdocaoModulo"/> a cada mudança de status — cobre também as candidaturas
        /// recusadas automaticamente ao concluir uma adoção.
        /// </summary>
        /// <param name="connection">Conexão aberta do chamador.</param>
        /// <param name="transacao">Transação em andamento do chamador.</param>
        /// <param name="animalId">Animal cujas candidaturas mudaram.</param>
        /// <returns>Quantidade de questionários cancelados.</returns>
        internal static Task<int> CancelarDeCandidaturasEncerradasAsync(
            IDbConnection connection, IDbTransaction transacao, int animalId)
        {
            return connection.ExecuteAsync(@"
                UPDATE questionarios_adocao q
                SET status = 'Cancelado', cancelado_em = NOW(), updated_at = NOW()
                FROM adocoes a
                WHERE a.id = q.adocao_id
                  AND a.animal_id = @AnimalId
                  AND a.status IN ('Recusada', 'Cancelada', 'Concluida')
                  AND q.status = 'Enviado'",
                new { AnimalId = animalId }, transacao);
        }

        // =====================================================================
        // Adotante (público, pelo link)
        // =====================================================================

        /// <summary>
        /// Abre o questionário pelo token do link: dados para a saudação e as perguntas.
        /// </summary>
        /// <param name="token">Token do link.</param>
        /// <returns>Dados da página, ou null se o token não existir.</returns>
        /// <exception cref="RegraDeNegocioException">Link já respondido, cancelado ou vencido.</exception>
        public async Task<QuestionarioPublicoDto?> AbrirAsync(string token)
        {
            using var connection = _dbFactory.CreateConnection();

            var dados = await connection.QueryFirstOrDefaultAsync<DadosLink>($@"
                SELECT q.id, q.adocao_id, q.status, q.expira_em, (q.expira_em > NOW()) AS dentro_do_prazo,
                       ad.nome AS nome_adotante, an.nome AS nome_animal,
                       fp.url AS foto_animal_url, fp.larguras AS foto_animal_larguras
                FROM questionarios_adocao q
                INNER JOIN adocoes   a  ON a.id  = q.adocao_id
                INNER JOIN adotantes ad ON ad.id = a.adotante_id
                INNER JOIN animais   an ON an.id = a.animal_id
                {AdocaoModulo.JoinFotoAnimal}
                WHERE q.token_hash = @Hash",
                new { Hash = CalcularHash(token) });

            if (dados is null)
                return null;

            GarantirAbertoParaResposta(dados);

            var perguntas = await connection.QueryAsync<QuestionarioPerguntaPublicaDto>(
                "SELECT id, enunciado, ajuda, tipo, opcoes, obrigatoria FROM questionario_itens WHERE questionario_id = @Id ORDER BY ordem, id",
                new { dados.Id });

            return new QuestionarioPublicoDto
            {
                PrimeiroNomeAdotante = PrimeiroNome(dados.NomeAdotante),
                NomeAnimal = dados.NomeAnimal,
                FotoAnimalUrl = dados.FotoAnimalUrl,
                FotoAnimalLarguras = dados.FotoAnimalLarguras,
                ExpiraEm = dados.ExpiraEm,
                Perguntas = perguntas.ToList()
            };
        }

        /// <summary>
        /// Grava as respostas do adotante e trava o questionário (respondido uma vez só).
        /// </summary>
        /// <param name="dto">Token e respostas.</param>
        /// <returns>true se gravou; null se o token não existir.</returns>
        /// <exception cref="RegraDeNegocioException">
        /// Link já respondido, cancelado ou vencido; resposta obrigatória em branco ou inválida.
        /// </exception>
        public async Task<bool?> ResponderAsync(QuestionarioResponderDto dto)
        {
            using var connection = _dbFactory.CreateConnection();
            using var transacao = connection.BeginTransaction();
            try
            {
                // FOR UPDATE: dois envios do mesmo formulário (clique duplo, duas abas) não gravam duas vezes.
                var dados = await connection.QueryFirstOrDefaultAsync<DadosLink>(@"
                    SELECT id, adocao_id, status, expira_em, (expira_em > NOW()) AS dentro_do_prazo
                    FROM questionarios_adocao
                    WHERE token_hash = @Hash
                    FOR UPDATE",
                    new { Hash = CalcularHash(dto.Token) }, transacao);

                if (dados is null)
                {
                    transacao.Rollback();
                    return null;
                }

                GarantirAbertoParaResposta(dados);

                var itens = (await connection.QueryAsync<QuestionarioItemModel>(
                    "SELECT id, ordem, enunciado, tipo, opcoes, obrigatoria FROM questionario_itens WHERE questionario_id = @Id ORDER BY ordem, id",
                    new { dados.Id }, transacao)).ToList();

                var respostas = ValidarRespostas(itens, dto.Respostas);

                await connection.ExecuteAsync(@"
                    UPDATE questionario_itens
                    SET resposta = @Resposta, resposta_opcoes = @RespostaOpcoes, updated_at = NOW()
                    WHERE id = @Id",
                    respostas, transacao);

                var travado = await connection.ExecuteAsync(@"
                    UPDATE questionarios_adocao
                    SET status = 'Respondido', respondido_em = NOW(), updated_at = NOW()
                    WHERE id = @Id AND status = 'Enviado' AND expira_em > NOW()",
                    new { dados.Id }, transacao);

                if (travado == 0)
                    throw new RegraDeNegocioException("Este link não está mais válido. Fale com a ONG para receber um novo.");

                // Só a contagem — as respostas são dado pessoal e não vão para a auditoria.
                var respondidas = respostas.Count(r => r.Resposta is not null || r.RespostaOpcoes is not null);
                await _auditoria.RegistrarAsync(connection, transacao,
                    CategoriaAuditoria.Adocao, AcoesAuditoria.QuestionarioRespondido, dados.AdocaoId,
                    $"{respondidas} de {itens.Count} pergunta(s) respondida(s).");

                transacao.Commit();
                return true;
            }
            catch
            {
                transacao.Rollback();
                throw;
            }
        }

        // =====================================================================
        // Auxiliares
        // =====================================================================

        /// <summary>
        /// Recusa link já respondido, cancelado ou vencido, com uma mensagem para o adotante.
        /// </summary>
        private static void GarantirAbertoParaResposta(DadosLink dados)
        {
            if (dados.Status == StatusQuestionario.Respondido)
                throw new RegraDeNegocioException("Este questionário já foi respondido. Obrigado!");

            if (dados.Status == StatusQuestionario.Cancelado)
                throw new RegraDeNegocioException("Este link não está mais válido. Fale com a ONG para receber um novo.");

            if (!dados.DentroDoPrazo)
                throw new RegraDeNegocioException("Este link expirou. Fale com a ONG para receber um novo.");
        }

        /// <summary>
        /// Confere cada resposta contra a pergunta enviada (pertence ao questionário, tipo,
        /// opção existente, tamanho, obrigatória) e devolve os valores normalizados para gravar —
        /// um por item, inclusive os deixados em branco.
        /// </summary>
        /// <param name="itens">Perguntas do questionário.</param>
        /// <param name="respostas">Respostas recebidas.</param>
        /// <returns>Parâmetros do UPDATE de cada item.</returns>
        /// <exception cref="RegraDeNegocioException">Alguma resposta é inválida.</exception>
        private static List<RespostaNormalizada> ValidarRespostas(
            List<QuestionarioItemModel> itens, List<QuestionarioResponderItemDto> respostas)
        {
            var idsDoQuestionario = itens.Select(i => i.Id).ToHashSet();
            var porItem = new Dictionary<int, QuestionarioResponderItemDto>();

            foreach (var resposta in respostas)
            {
                if (!idsDoQuestionario.Contains(resposta.ItemId))
                    throw new RegraDeNegocioException(
                        "Uma das respostas não pertence a este questionário. Recarregue a página e tente de novo.");

                if (!porItem.TryAdd(resposta.ItemId, resposta))
                    throw new RegraDeNegocioException("Uma pergunta foi respondida mais de uma vez.");
            }

            var normalizadas = new List<RespostaNormalizada>(itens.Count);

            foreach (var item in itens)
            {
                porItem.TryGetValue(item.Id, out var resposta);
                var valor = Normalizar(resposta?.Valor);
                string[]? valores = null;
                var pergunta = $"\"{Resumir(item.Enunciado)}\"";

                switch (item.Tipo)
                {
                    case TipoPergunta.TextoCurto when valor?.Length > MaximoTextoCurto:
                        throw new RegraDeNegocioException(
                            $"A resposta de {pergunta} deve ter no máximo {MaximoTextoCurto} caracteres.");

                    case TipoPergunta.TextoLongo when valor?.Length > MaximoTextoLongo:
                        throw new RegraDeNegocioException(
                            $"A resposta de {pergunta} deve ter no máximo {MaximoTextoLongo} caracteres.");

                    case TipoPergunta.SimNao when valor is not null:
                        valor = valor.Equals(Sim, StringComparison.OrdinalIgnoreCase) ? Sim
                              : valor.Equals(Nao, StringComparison.OrdinalIgnoreCase)
                                || valor.Equals("Não", StringComparison.OrdinalIgnoreCase) ? Nao
                              : throw new RegraDeNegocioException($"Responda {pergunta} com Sim ou Não.");
                        break;

                    case TipoPergunta.EscolhaUnica when valor is not null:
                        valor = OpcaoCadastrada(item, valor)
                            ?? throw new RegraDeNegocioException($"Escolha uma das opções de {pergunta}.");
                        break;

                    case TipoPergunta.MultiplaEscolha:
                        valor = null;
                        var marcadas = (resposta?.Valores ?? [])
                            .Select(Normalizar)
                            .OfType<string>()
                            .Select(v => OpcaoCadastrada(item, v)
                                ?? throw new RegraDeNegocioException($"Escolha só entre as opções de {pergunta}."))
                            .ToHashSet();
                        // Grava na ordem das opções, não na ordem dos cliques.
                        valores = marcadas.Count > 0 ? item.Opcoes.Where(marcadas.Contains).ToArray() : null;
                        break;

                    case TipoPergunta.Numero when valor is not null:
                        valor = NormalizarNumero(valor)
                            ?? throw new RegraDeNegocioException($"Responda {pergunta} com um número.");
                        break;
                }

                if (item.Obrigatoria && valor is null && valores is null)
                    throw new RegraDeNegocioException($"Responda a pergunta {pergunta}.");

                normalizadas.Add(new RespostaNormalizada(item.Id, valor, valores));
            }

            return normalizadas;
        }

        /// <summary>
        /// Opção da pergunta que corresponde ao valor (sem diferenciar maiúsculas), no texto
        /// cadastrado — ou null se não existir.
        /// </summary>
        private static string? OpcaoCadastrada(QuestionarioItemModel item, string valor) =>
            item.Opcoes.FirstOrDefault(o => o.Equals(valor, StringComparison.OrdinalIgnoreCase));

        /// <summary>
        /// Lê um número com vírgula ou ponto decimal e o devolve no formato invariante
        /// ("1,5" → "1.5"). Null se não for um número.
        /// </summary>
        private static string? NormalizarNumero(string valor)
        {
            if (valor.Length > MaximoNumero)
                return null;

            return decimal.TryParse(valor.Replace(',', '.'),
                    NumberStyles.AllowLeadingSign | NumberStyles.AllowDecimalPoint,
                    CultureInfo.InvariantCulture, out var numero)
                ? numero.ToString(CultureInfo.InvariantCulture)
                : null;
        }

        /// <summary>
        /// Token do link: 32 bytes aleatórios (256 bits) em base64url — 43 caracteres seguros na URL.
        /// </summary>
        private static string GerarToken() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));

        /// <summary>
        /// SHA-256 (hex minúsculo) do token — é o que fica no banco.
        /// </summary>
        private static string CalcularHash(string token) =>
            Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

        /// <summary>
        /// Primeira palavra do nome, para a saudação ("Mariana Souza" → "Mariana").
        /// </summary>
        private static string PrimeiroNome(string nome) =>
            nome.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .FirstOrDefault() ?? string.Empty;

        /// <summary>
        /// Apara o texto; vazio vira nulo.
        /// </summary>
        private static string? Normalizar(string? texto) =>
            string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();

        /// <summary>
        /// Encurta o enunciado para as mensagens de erro.
        /// </summary>
        private static string Resumir(string texto) =>
            texto.Length <= 60 ? texto : texto[..57] + "...";

        /// <summary>
        /// Valores de uma resposta prontos para o UPDATE do item.
        /// </summary>
        /// <param name="Id">ID do item.</param>
        /// <param name="Resposta">Valor (texto, número, Sim/Nao ou opção).</param>
        /// <param name="RespostaOpcoes">Opções marcadas (múltipla escolha).</param>
        private sealed record RespostaNormalizada(int Id, string? Resposta, string[]? RespostaOpcoes);

        /// <summary>
        /// Linha do questionário lida pelo token (estado do link + dados da saudação).
        /// </summary>
        private sealed class DadosLink
        {
            /// <summary>ID do questionário.</summary>
            public int Id { get; set; }

            /// <summary>Candidatura do questionário.</summary>
            public int AdocaoId { get; set; }

            /// <summary>Status gravado.</summary>
            public StatusQuestionario Status { get; set; }

            /// <summary>Fim do prazo do link.</summary>
            public DateTime ExpiraEm { get; set; }

            /// <summary>Prazo ainda não venceu (comparado no banco, com o relógio do banco).</summary>
            public bool DentroDoPrazo { get; set; }

            /// <summary>Nome completo do adotante (só o primeiro nome sai na resposta).</summary>
            public string NomeAdotante { get; set; } = string.Empty;

            /// <summary>Nome do animal.</summary>
            public string NomeAnimal { get; set; } = string.Empty;

            /// <summary>Foto de capa do animal.</summary>
            public string? FotoAnimalUrl { get; set; }

            /// <summary>Larguras da foto de capa.</summary>
            public int[]? FotoAnimalLarguras { get; set; }
        }
    }
}
