using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using OngAnimais.Common;
using OngAnimais.Configurations;
using OngAnimais.DTOs;
using OngAnimais.Modulos;

namespace OngAnimais.Controllers
{
    /// <summary>
    /// Controller do questionário de adoção.
    /// <list type="bullet">
    /// <item>Equipe (funcionário logado, qualquer perfil): enviar, consultar e cancelar o
    /// questionário de uma candidatura — rotas sob <c>/api/adocao/{adocaoId}/questionario</c>.</item>
    /// <item>Adotante (público, sem login): abrir e responder pelo token do link —
    /// <c>/api/questionario/abrir</c> e <c>/api/questionario/responder</c>. O token vai no
    /// corpo, nunca na URL da API.</item>
    /// </list>
    /// </summary>
    [ApiController]
    [Route("api/questionario")]
    [Authorize]
    public class QuestionarioController : ControllerBase
    {
        private readonly QuestionarioModulo _modulo;

        /// <summary>
        /// Inicializa o controller com o módulo do questionário.
        /// </summary>
        /// <param name="modulo">Módulo de regra de negócio do questionário.</param>
        public QuestionarioController(QuestionarioModulo modulo)
        {
            _modulo = modulo;
        }

        /// <summary>
        /// Envia o questionário de uma candidatura: copia as perguntas ativas e gera o token do
        /// link (o front monta <c>{site}/questionario/{token}</c>). Se já havia um link aberto,
        /// ele é cancelado. O token só é devolvido aqui.
        /// </summary>
        /// <param name="adocaoId">ID da candidatura.</param>
        /// <returns>Token e prazo do link.</returns>
        /// <response code="201">Questionário criado.</response>
        /// <response code="400">Candidatura encerrada ou nenhuma pergunta ativa cadastrada.</response>
        /// <response code="404">Candidatura não encontrada.</response>
        [HttpPost("~/api/adocao/{adocaoId:int}/questionario")]
        [ProducesResponseType(typeof(ApiResponse<QuestionarioEnviadoDto>), StatusCodes.Status201Created)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Enviar(int adocaoId)
        {
            var enviado = await _modulo.EnviarAsync(adocaoId);

            if (enviado is null)
                return NotFound(ApiResponse<object>.Erro("Adoção não encontrada."));

            var response = ApiResponse<QuestionarioEnviadoDto>.Ok(enviado, "Questionário gerado. Envie o link ao adotante.");
            return CreatedAtAction(nameof(ObterPorAdocao), new { adocaoId }, response);
        }

        /// <summary>
        /// Obtém o último questionário de uma candidatura, com as perguntas e as respostas.
        /// <c>dados</c> vem nulo se a candidatura nunca recebeu questionário.
        /// </summary>
        /// <param name="adocaoId">ID da candidatura.</param>
        /// <returns>O questionário, ou nulo.</returns>
        /// <response code="200">Consulta feita (com ou sem questionário).</response>
        /// <response code="404">Candidatura não encontrada.</response>
        [HttpGet("~/api/adocao/{adocaoId:int}/questionario")]
        [ProducesResponseType(typeof(ApiResponse<QuestionarioAdocaoRespostaDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ObterPorAdocao(int adocaoId)
        {
            var (adocaoEncontrada, questionario) = await _modulo.ObterUltimoPorAdocaoAsync(adocaoId);

            if (!adocaoEncontrada)
                return NotFound(ApiResponse<object>.Erro("Adoção não encontrada."));

            return Ok(ApiResponse<QuestionarioAdocaoRespostaDto?>.Ok(questionario,
                questionario is null ? "Nenhum questionário enviado para esta candidatura." : "Questionário encontrado."));
        }

        /// <summary>
        /// Cancela o link do questionário aberto de uma candidatura.
        /// </summary>
        /// <param name="adocaoId">ID da candidatura.</param>
        /// <returns>true se cancelado.</returns>
        /// <response code="200">Link cancelado.</response>
        /// <response code="400">Não há questionário aguardando resposta.</response>
        /// <response code="404">Candidatura não encontrada.</response>
        [HttpPut("~/api/adocao/{adocaoId:int}/questionario/cancelar")]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Cancelar(int adocaoId)
        {
            var cancelado = await _modulo.CancelarAsync(adocaoId);

            if (cancelado is null)
                return NotFound(ApiResponse<object>.Erro("Adoção não encontrada."));

            return Ok(ApiResponse<object>.Ok(true, "Link do questionário cancelado."));
        }

        /// <summary>
        /// Abre o questionário pelo token do link (página pública). Traz só o primeiro nome do
        /// adotante, o animal e as perguntas.
        /// </summary>
        /// <param name="dto">Token do link.</param>
        /// <returns>Dados da página do questionário.</returns>
        /// <response code="200">Questionário aberto.</response>
        /// <response code="400">Link já respondido, cancelado ou vencido.</response>
        /// <response code="404">Link inválido.</response>
        [HttpPost("abrir")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(ApiResponse<QuestionarioPublicoDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Abrir([FromBody] QuestionarioTokenDto dto)
        {
            var questionario = await _modulo.AbrirAsync(dto.Token);

            if (questionario is null)
                return NotFound(ApiResponse<object>.Erro("Link inválido. Confira se ele foi copiado inteiro."));

            return Ok(ApiResponse<QuestionarioPublicoDto>.Ok(questionario, "Questionário encontrado."));
        }

        /// <summary>
        /// Grava as respostas do adotante. Depois disso o questionário fica travado.
        /// </summary>
        /// <param name="dto">Token e respostas.</param>
        /// <returns>true se gravado.</returns>
        /// <response code="200">Respostas enviadas.</response>
        /// <response code="400">Resposta inválida ou link já respondido, cancelado ou vencido.</response>
        /// <response code="404">Link inválido.</response>
        /// <response code="429">Muitas tentativas seguidas — aguarde antes de tentar de novo.</response>
        [HttpPost("responder")]
        [AllowAnonymous]
        [EnableRateLimiting(RateLimitConfig.PoliticaEscritaPublica)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Responder([FromBody] QuestionarioResponderDto dto)
        {
            var respondido = await _modulo.ResponderAsync(dto);

            if (respondido is null)
                return NotFound(ApiResponse<object>.Erro("Link inválido. Confira se ele foi copiado inteiro."));

            return Ok(ApiResponse<object>.Ok(true, "Respostas enviadas. Obrigado!"));
        }
    }
}
