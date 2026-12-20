using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OngAnimais.Common;
using OngAnimais.DTOs;
using OngAnimais.Enums;
using OngAnimais.Modulos;

namespace OngAnimais.Controllers
{
    /// <summary>
    /// Controller do cadastro das perguntas do questionário de adoção. Exclusivo de Admin
    /// (Comum recebe 404, como nas demais áreas de Admin).
    /// </summary>
    [ApiController]
    [Route("api/pergunta")]
    [Authorize(Roles = nameof(PerfilUsuario.Admin))]
    public class PerguntaController : ControllerBase
    {
        private readonly PerguntaModulo _modulo;

        /// <summary>
        /// Inicializa o controller com o módulo de perguntas.
        /// </summary>
        /// <param name="modulo">Módulo de regra de negócio das perguntas.</param>
        public PerguntaController(PerguntaModulo modulo)
        {
            _modulo = modulo;
        }

        /// <summary>
        /// Lista todas as perguntas (ativas e inativas) na ordem do questionário.
        /// Sem paginação — é uma lista curta, editada como um todo.
        /// </summary>
        /// <returns>Perguntas em ordem.</returns>
        /// <response code="200">Lista retornada com sucesso.</response>
        [HttpGet]
        [ProducesResponseType(typeof(ApiResponse<List<PerguntaAdocaoRespostaDto>>), StatusCodes.Status200OK)]
        public async Task<IActionResult> Listar()
        {
            var perguntas = await _modulo.ListarAsync();
            return Ok(ApiResponse<List<PerguntaAdocaoRespostaDto>>.Ok(perguntas, "Perguntas listadas com sucesso."));
        }

        /// <summary>
        /// Obtém uma pergunta pelo identificador.
        /// </summary>
        /// <param name="id">ID da pergunta.</param>
        /// <returns>A pergunta.</returns>
        /// <response code="200">Pergunta encontrada.</response>
        /// <response code="404">Pergunta não encontrada.</response>
        [HttpGet("{id:int}")]
        [ProducesResponseType(typeof(ApiResponse<PerguntaAdocaoRespostaDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ObterPorId(int id)
        {
            var pergunta = await _modulo.ObterPorIdAsync(id);

            if (pergunta is null)
                return NotFound(ApiResponse<object>.Erro("Pergunta não encontrada."));

            return Ok(ApiResponse<PerguntaAdocaoRespostaDto>.Ok(pergunta, "Pergunta encontrada com sucesso."));
        }

        /// <summary>
        /// Cadastra uma pergunta (ativa, no fim da lista).
        /// </summary>
        /// <param name="dto">Dados da pergunta.</param>
        /// <returns>A pergunta criada.</returns>
        /// <response code="201">Pergunta criada com sucesso.</response>
        /// <response code="400">Dados inválidos (ex.: pergunta de escolha com menos de 2 opções).</response>
        [HttpPost]
        [ProducesResponseType(typeof(ApiResponse<PerguntaAdocaoRespostaDto>), StatusCodes.Status201Created)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> Criar([FromBody] PerguntaAdocaoCreateDto dto)
        {
            var pergunta = await _modulo.CriarAsync(dto);
            var response = ApiResponse<PerguntaAdocaoRespostaDto>.Ok(pergunta, "Pergunta cadastrada com sucesso.");
            return CreatedAtAction(nameof(ObterPorId), new { id = pergunta.Id }, response);
        }

        /// <summary>
        /// Edita uma pergunta. Questionários já enviados não mudam (guardam a cópia da pergunta).
        /// </summary>
        /// <param name="id">ID da pergunta.</param>
        /// <param name="dto">Novos dados.</param>
        /// <returns>A pergunta atualizada.</returns>
        /// <response code="200">Pergunta atualizada com sucesso.</response>
        /// <response code="400">Dados inválidos.</response>
        /// <response code="404">Pergunta não encontrada.</response>
        [HttpPut("{id:int}")]
        [ProducesResponseType(typeof(ApiResponse<PerguntaAdocaoRespostaDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Atualizar(int id, [FromBody] PerguntaAdocaoUpdateDto dto)
        {
            var pergunta = await _modulo.AtualizarAsync(id, dto);

            if (pergunta is null)
                return NotFound(ApiResponse<object>.Erro("Pergunta não encontrada."));

            return Ok(ApiResponse<PerguntaAdocaoRespostaDto>.Ok(pergunta, "Pergunta atualizada com sucesso."));
        }

        /// <summary>
        /// Reordena as perguntas: recebe os ids de todas, na nova ordem.
        /// </summary>
        /// <param name="dto">Ids na nova ordem.</param>
        /// <returns>As perguntas na nova ordem.</returns>
        /// <response code="200">Ordem atualizada com sucesso.</response>
        /// <response code="400">A lista não corresponde às perguntas cadastradas.</response>
        [HttpPut("ordem")]
        [ProducesResponseType(typeof(ApiResponse<List<PerguntaAdocaoRespostaDto>>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> Reordenar([FromBody] PerguntaAdocaoOrdemDto dto)
        {
            var perguntas = await _modulo.ReordenarAsync(dto);
            return Ok(ApiResponse<List<PerguntaAdocaoRespostaDto>>.Ok(perguntas, "Ordem das perguntas atualizada."));
        }

        /// <summary>
        /// Exclui uma pergunta. Questionários já enviados mantêm a cópia dela.
        /// Para só tirá-la dos próximos envios, prefira desativar.
        /// </summary>
        /// <param name="id">ID da pergunta.</param>
        /// <returns>true se excluída.</returns>
        /// <response code="200">Pergunta excluída com sucesso.</response>
        /// <response code="404">Pergunta não encontrada.</response>
        [HttpDelete("{id:int}")]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Excluir(int id)
        {
            var excluida = await _modulo.ExcluirAsync(id);

            if (!excluida)
                return NotFound(ApiResponse<object>.Erro("Pergunta não encontrada."));

            return Ok(ApiResponse<object>.Ok(true, "Pergunta excluída com sucesso."));
        }
    }
}
