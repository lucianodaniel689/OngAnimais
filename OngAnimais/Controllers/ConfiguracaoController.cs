using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OngAnimais.Common;
using OngAnimais.DTOs;
using OngAnimais.Enums;
using OngAnimais.Modulos;

namespace OngAnimais.Controllers
{
    /// <summary>
    /// Controller das configurações da ONG (painel de customização).
    /// Exclusivo de Admin por padrão — só a leitura pública (<c>GET /publica</c>), usada pelo
    /// site para montar as páginas, é aberta. Além do <c>[Authorize]</c>, o módulo revalida no
    /// banco que o operador ainda é um Admin ativo (o perfil do JWT pode estar desatualizado).
    /// </summary>
    [ApiController]
    [Route("api/configuracao")]
    [Authorize(Roles = nameof(PerfilUsuario.Admin))]
    public class ConfiguracaoController : ControllerBase
    {
        private readonly ConfiguracaoModulo _modulo;

        /// <summary>
        /// Inicializa o controller com o módulo de configurações.
        /// </summary>
        /// <param name="modulo">Módulo de regra de negócio das configurações da ONG.</param>
        public ConfiguracaoController(ConfiguracaoModulo modulo)
        {
            _modulo = modulo;
        }

        /// <summary>
        /// Obtém as configurações que o site precisa para montar as páginas (identidade,
        /// contato, espécies atendidas, formulário de adoção e módulos).
        /// Público — não traz as regras internas de adoção.
        /// </summary>
        /// <returns>Configurações públicas da ONG.</returns>
        /// <response code="200">Configurações retornadas com sucesso.</response>
        /// <response code="404">Configuração da ONG não encontrada (script 011 não executado).</response>
        [HttpGet("publica")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(ApiResponse<ConfiguracaoOngPublicaDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ObterPublica()
        {
            var configuracao = await _modulo.ObterPublicaAsync();
            if (configuracao is null)
                return NotFound(ApiResponse<ConfiguracaoOngPublicaDto>.Erro("Configuração da ONG não encontrada."));

            return Ok(ApiResponse<ConfiguracaoOngPublicaDto>.Ok(configuracao, "Configurações obtidas com sucesso."));
        }

        /// <summary>
        /// Obtém a configuração completa da ONG para a tela de edição do painel.
        /// </summary>
        /// <returns>Configuração completa (inclui as regras internas de adoção).</returns>
        /// <response code="200">Configuração retornada com sucesso.</response>
        /// <response code="404">Usuário não é Admin (o 403 é respondido como 404 para não revelar o recurso) ou configuração não encontrada.</response>
        [HttpGet]
        [ProducesResponseType(typeof(ApiResponse<ConfiguracaoOngRespostaDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Obter()
        {
            var configuracao = await _modulo.ObterAsync();
            if (configuracao is null)
                return NotFound(ApiResponse<ConfiguracaoOngRespostaDto>.Erro("Configuração da ONG não encontrada."));

            return Ok(ApiResponse<ConfiguracaoOngRespostaDto>.Ok(configuracao, "Configuração obtida com sucesso."));
        }

        /// <summary>
        /// Atualiza a configuração inteira da ONG. A alteração fica registrada na auditoria
        /// (categoria Configuracao) com os campos que mudaram.
        /// </summary>
        /// <param name="dto">Nova configuração completa.</param>
        /// <returns>Configuração atualizada.</returns>
        /// <response code="200">Configuração atualizada com sucesso.</response>
        /// <response code="400">Dados inválidos.</response>
        /// <response code="404">Usuário não é Admin (o 403 é respondido como 404 para não revelar o recurso) ou configuração não encontrada.</response>
        [HttpPut]
        [ProducesResponseType(typeof(ApiResponse<ConfiguracaoOngRespostaDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Atualizar([FromBody] ConfiguracaoOngUpdateDto dto)
        {
            var configuracao = await _modulo.AtualizarAsync(dto);
            if (configuracao is null)
                return NotFound(ApiResponse<ConfiguracaoOngRespostaDto>.Erro("Configuração da ONG não encontrada."));

            return Ok(ApiResponse<ConfiguracaoOngRespostaDto>.Ok(configuracao, "Configurações atualizadas com sucesso."));
        }
    }
}
