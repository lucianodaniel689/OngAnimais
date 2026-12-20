using Dapper;
using OngAnimais.Common.Auditoria;
using OngAnimais.Common.Exceptions;
using OngAnimais.Data;
using OngAnimais.DTOs;
using OngAnimais.Enums;

namespace OngAnimais.Modulos
{
    /// <summary>
    /// Módulo responsável pelo cadastro das perguntas do questionário de adoção
    /// (tabela 'perguntas_adocao'). Editar ou excluir uma pergunta não afeta questionários
    /// já enviados: eles guardam a cópia da pergunta em 'questionario_itens'.
    /// </summary>
    public class PerguntaModulo
    {
        private readonly DbConnectionFactory _dbFactory;
        private readonly AuditoriaModulo _auditoria;

        /// <summary>
        /// Tamanho máximo de cada opção (espelha <c>VARCHAR(150)[]</c>).
        /// </summary>
        private const int TamanhoMaximoOpcao = 150;

        /// <summary>
        /// Quantidade de opções aceita nos tipos de escolha (espelha o CHECK do banco).
        /// </summary>
        private const int MinimoOpcoes = 2, MaximoOpcoes = 20;

        private const string SqlColunas = @"
            id, enunciado, ajuda, tipo, opcoes, obrigatoria, ordem, ativa,
            created_at AS data_criacao, updated_at AS data_atualizacao";

        /// <summary>
        /// Inicializa o módulo com as dependências necessárias.
        /// </summary>
        /// <param name="dbFactory">Fábrica de conexão com o banco.</param>
        /// <param name="auditoria">Módulo de auditoria.</param>
        public PerguntaModulo(DbConnectionFactory dbFactory, AuditoriaModulo auditoria)
        {
            _dbFactory = dbFactory;
            _auditoria = auditoria;
        }

        /// <summary>
        /// Lista todas as perguntas (ativas e inativas) na ordem do questionário.
        /// Sem paginação: é uma lista curta e ordenada, editada como um todo.
        /// </summary>
        /// <returns>Perguntas em ordem crescente.</returns>
        public async Task<List<PerguntaAdocaoRespostaDto>> ListarAsync()
        {
            using var connection = _dbFactory.CreateConnection();
            var perguntas = await connection.QueryAsync<PerguntaAdocaoRespostaDto>(
                $"SELECT {SqlColunas} FROM perguntas_adocao ORDER BY ordem, id");
            return perguntas.ToList();
        }

        /// <summary>
        /// Obtém uma pergunta pelo identificador.
        /// </summary>
        /// <param name="id">ID da pergunta.</param>
        /// <returns>A pergunta, ou null se não existir.</returns>
        public async Task<PerguntaAdocaoRespostaDto?> ObterPorIdAsync(int id)
        {
            using var connection = _dbFactory.CreateConnection();
            return await connection.QueryFirstOrDefaultAsync<PerguntaAdocaoRespostaDto>(
                $"SELECT {SqlColunas} FROM perguntas_adocao WHERE id = @Id", new { Id = id });
        }

        /// <summary>
        /// Cadastra uma pergunta, ativa e no fim da lista.
        /// </summary>
        /// <param name="dto">Dados da pergunta.</param>
        /// <returns>A pergunta criada.</returns>
        /// <exception cref="RegraDeNegocioException">Opções inválidas para o tipo.</exception>
        public async Task<PerguntaAdocaoRespostaDto> CriarAsync(PerguntaAdocaoCreateDto dto)
        {
            var tipo = dto.Tipo!.Value;
            var opcoes = NormalizarOpcoes(tipo, dto.Opcoes);

            using var connection = _dbFactory.CreateConnection();
            using var transacao = connection.BeginTransaction();
            try
            {
                // A posição é calculada no próprio INSERT (fim da lista).
                var pergunta = await connection.QueryFirstAsync<PerguntaAdocaoRespostaDto>($@"
                    INSERT INTO perguntas_adocao (enunciado, ajuda, tipo, opcoes, obrigatoria, ordem, ativa, created_at, updated_at)
                    VALUES (@Enunciado, @Ajuda, @Tipo, @Opcoes, @Obrigatoria,
                            (SELECT COALESCE(MAX(ordem), 0) + 1 FROM perguntas_adocao), TRUE, NOW(), NOW())
                    RETURNING {SqlColunas}",
                    new
                    {
                        Enunciado = dto.Enunciado.Trim(),
                        Ajuda = Normalizar(dto.Ajuda),
                        Tipo = tipo.ToString(),
                        Opcoes = opcoes,
                        Obrigatoria = dto.Obrigatoria!.Value
                    }, transacao);

                await _auditoria.RegistrarAsync(connection, transacao,
                    CategoriaAuditoria.Configuracao, AcoesAuditoria.PerguntaCriada, pergunta.Id,
                    $"\"{Resumir(pergunta.Enunciado)}\" ({tipo})");

                transacao.Commit();
                return pergunta;
            }
            catch
            {
                transacao.Rollback();
                throw;
            }
        }

        /// <summary>
        /// Edita uma pergunta (todos os campos, menos a posição).
        /// </summary>
        /// <param name="id">ID da pergunta.</param>
        /// <param name="dto">Novos dados.</param>
        /// <returns>A pergunta atualizada, ou null se não existir.</returns>
        /// <exception cref="RegraDeNegocioException">Opções inválidas para o tipo.</exception>
        public async Task<PerguntaAdocaoRespostaDto?> AtualizarAsync(int id, PerguntaAdocaoUpdateDto dto)
        {
            var tipo = dto.Tipo!.Value;
            var opcoes = NormalizarOpcoes(tipo, dto.Opcoes);

            using var connection = _dbFactory.CreateConnection();
            using var transacao = connection.BeginTransaction();
            try
            {
                var pergunta = await connection.QueryFirstOrDefaultAsync<PerguntaAdocaoRespostaDto>($@"
                    UPDATE perguntas_adocao SET
                        enunciado   = @Enunciado,
                        ajuda       = @Ajuda,
                        tipo        = @Tipo,
                        opcoes      = @Opcoes,
                        obrigatoria = @Obrigatoria,
                        ativa       = @Ativa,
                        updated_at  = NOW()
                    WHERE id = @Id
                    RETURNING {SqlColunas}",
                    new
                    {
                        Id = id,
                        Enunciado = dto.Enunciado.Trim(),
                        Ajuda = Normalizar(dto.Ajuda),
                        Tipo = tipo.ToString(),
                        Opcoes = opcoes,
                        Obrigatoria = dto.Obrigatoria!.Value,
                        Ativa = dto.Ativa!.Value
                    }, transacao);

                if (pergunta is null)
                {
                    transacao.Rollback();
                    return null;
                }

                await _auditoria.RegistrarAsync(connection, transacao,
                    CategoriaAuditoria.Configuracao, AcoesAuditoria.PerguntaAtualizada, pergunta.Id,
                    $"\"{Resumir(pergunta.Enunciado)}\" ({tipo}{(pergunta.Ativa ? "" : ", inativa")})");

                transacao.Commit();
                return pergunta;
            }
            catch
            {
                transacao.Rollback();
                throw;
            }
        }

        /// <summary>
        /// Reordena as perguntas. A lista precisa ter todas as perguntas, sem repetir — assim
        /// uma tela desatualizada (outra pessoa criou/excluiu uma pergunta) não grava uma
        /// ordem parcial.
        /// </summary>
        /// <param name="dto">Ids na nova ordem.</param>
        /// <returns>As perguntas na nova ordem.</returns>
        /// <exception cref="RegraDeNegocioException">A lista não corresponde às perguntas cadastradas.</exception>
        public async Task<List<PerguntaAdocaoRespostaDto>> ReordenarAsync(PerguntaAdocaoOrdemDto dto)
        {
            using var connection = _dbFactory.CreateConnection();
            using var transacao = connection.BeginTransaction();
            try
            {
                // FOR UPDATE: ninguém cria/exclui pergunta no meio da reordenação.
                var existentes = (await connection.QueryAsync<int>(
                    "SELECT id FROM perguntas_adocao FOR UPDATE", transaction: transacao)).ToHashSet();

                var ids = dto.Ids;
                if (ids.Count != existentes.Count || ids.Distinct().Count() != ids.Count || !existentes.SetEquals(ids))
                    throw new RegraDeNegocioException(
                        "A lista de perguntas mudou enquanto você editava. Recarregue a página e tente de novo.");

                // Um UPDATE só: os dois arrays vão como int[] nativos e o UNNEST os emparelha.
                await connection.ExecuteAsync(@"
                    UPDATE perguntas_adocao p
                    SET ordem = v.ordem, updated_at = NOW()
                    FROM UNNEST(@Ids, @Ordens) AS v(id, ordem)
                    WHERE p.id = v.id AND p.ordem <> v.ordem",
                    new { Ids = ids.ToArray(), Ordens = Enumerable.Range(1, ids.Count).ToArray() }, transacao);

                await _auditoria.RegistrarAsync(connection, transacao,
                    CategoriaAuditoria.Configuracao, AcoesAuditoria.PerguntasReordenadas,
                    detalhes: $"Nova ordem (ids): {string.Join(", ", ids)}");

                var perguntas = await connection.QueryAsync<PerguntaAdocaoRespostaDto>(
                    $"SELECT {SqlColunas} FROM perguntas_adocao ORDER BY ordem, id", transaction: transacao);

                transacao.Commit();
                return perguntas.ToList();
            }
            catch
            {
                transacao.Rollback();
                throw;
            }
        }

        /// <summary>
        /// Exclui uma pergunta. Questionários já enviados mantêm a cópia dela (o vínculo
        /// vira NULL). Para só tirá-la dos próximos envios, prefira desativar.
        /// </summary>
        /// <param name="id">ID da pergunta.</param>
        /// <returns>true se excluiu; false se não existia.</returns>
        public async Task<bool> ExcluirAsync(int id)
        {
            using var connection = _dbFactory.CreateConnection();
            using var transacao = connection.BeginTransaction();
            try
            {
                var enunciado = await connection.QueryFirstOrDefaultAsync<string>(
                    "DELETE FROM perguntas_adocao WHERE id = @Id RETURNING enunciado", new { Id = id }, transacao);

                if (enunciado is null)
                {
                    transacao.Rollback();
                    return false;
                }

                await _auditoria.RegistrarAsync(connection, transacao,
                    CategoriaAuditoria.Configuracao, AcoesAuditoria.PerguntaExcluida, id,
                    $"\"{Resumir(enunciado)}\"");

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
        /// Valida e normaliza as opções conforme o tipo: nos tipos de escolha, apara, descarta
        /// vazias e repetidas (sem diferenciar maiúsculas) e exige de 2 a 20; nos demais tipos,
        /// descarta o que vier (as opções não fazem sentido ali).
        /// </summary>
        /// <param name="tipo">Tipo da pergunta.</param>
        /// <param name="opcoes">Opções recebidas.</param>
        /// <returns>Array pronto para a coluna <c>VARCHAR[]</c>.</returns>
        /// <exception cref="RegraDeNegocioException">Quantidade ou tamanho inválido.</exception>
        private static string[] NormalizarOpcoes(TipoPergunta tipo, List<string>? opcoes)
        {
            if (tipo is not (TipoPergunta.EscolhaUnica or TipoPergunta.MultiplaEscolha))
                return [];

            var normalizadas = (opcoes ?? [])
                .Select(o => o?.Trim() ?? string.Empty)
                .Where(o => o.Length > 0)
                .DistinctBy(o => o.ToLowerInvariant())
                .ToArray();

            if (normalizadas.Any(o => o.Length > TamanhoMaximoOpcao))
                throw new RegraDeNegocioException($"Cada opção pode ter no máximo {TamanhoMaximoOpcao} caracteres.");

            if (normalizadas.Length is < MinimoOpcoes or > MaximoOpcoes)
                throw new RegraDeNegocioException(
                    $"Perguntas de escolha precisam ter de {MinimoOpcoes} a {MaximoOpcoes} opções diferentes.");

            return normalizadas;
        }

        /// <summary>
        /// Apara o texto; vazio vira nulo.
        /// </summary>
        private static string? Normalizar(string? texto) =>
            string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();

        /// <summary>
        /// Encurta o enunciado para o detalhe da auditoria.
        /// </summary>
        private static string Resumir(string texto) =>
            texto.Length <= 80 ? texto : texto[..77] + "...";
    }
}
