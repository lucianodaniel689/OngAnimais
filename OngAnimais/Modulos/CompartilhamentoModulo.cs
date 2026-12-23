using System.Text.RegularExpressions;
using OngAnimais.DTOs;
using OngAnimais.Enums;

namespace OngAnimais.Modulos
{
    /// <summary>
    /// Monta a prévia (Open Graph) dos links do site para os robôs de compartilhamento
    /// (WhatsApp, Facebook, Telegram...). Esses robôs não executam JavaScript: sem isto, o link
    /// de um animal aparecia com a prévia genérica do <c>index.html</c>. O Caddy
    /// (<c>frontend/Caddyfile</c>) manda só esses robôs para o <c>CompartilharController</c>;
    /// visitantes recebem o site normal. Só usa dados públicos (os mesmos da página do animal).
    /// </summary>
    public partial class CompartilhamentoModulo
    {
        /// <summary>
        /// Maior largura de foto usada na prévia. O WhatsApp descarta imagem de prévia pesada
        /// (~300 KB); a versão de 800px fica bem abaixo disso (medido: até ~240 KB) e ainda sai
        /// nítida no cartão grande.
        /// </summary>
        public const int LarguraMaximaImagem = 800;

        /// <summary>
        /// Tamanho máximo da descrição do cartão (o WhatsApp mostra 2–3 linhas).
        /// </summary>
        private const int TamanhoMaximoDescricao = 200;

        /// <summary>
        /// Nome usado se a configuração da ONG não existir (script 011 não executado).
        /// </summary>
        private const string NomeOngPadrao = "ONG";

        private readonly AnimalModulo _animais;
        private readonly ConfiguracaoModulo _configuracao;

        /// <summary>
        /// Inicializa o módulo com os módulos de animais e de configuração.
        /// </summary>
        /// <param name="animais">Módulo de animais (leitura pública do animal).</param>
        /// <param name="configuracao">Módulo de configuração (nome da ONG).</param>
        public CompartilhamentoModulo(AnimalModulo animais, ConfiguracaoModulo configuracao)
        {
            _animais = animais;
            _configuracao = configuracao;
        }

        /// <summary>
        /// Prévia da página de um animal (<c>/animais/{id}</c>): nome, descrição e foto principal.
        /// </summary>
        /// <param name="id">ID do animal.</param>
        /// <returns>
        /// A prévia do animal, ou <c>null</c> se ele não existir ou estiver inativo (o controller
        /// responde com a prévia geral do site).
        /// </returns>
        public async Task<PreviaCompartilhamentoDto?> ObterPreviaAnimalAsync(int id)
        {
            var animal = await _animais.ObterPorIdAsync(id);
            if (animal is null || !animal.Ativo)
                return null;

            var nomeOng = await ObterNomeOngAsync();
            var descricao = Resumir(animal.Descricao);
            if (string.IsNullOrEmpty(descricao))
            {
                descricao = animal.Status == StatusAnimal.Disponivel
                    ? $"{animal.Nome} está disponível para adoção na {nomeOng}."
                    : $"Conheça os animais disponíveis para adoção na {nomeOng}.";
            }

            return new PreviaCompartilhamentoDto
            {
                NomeOng = nomeOng,
                Titulo = $"{animal.Nome} · {nomeOng}",
                Descricao = descricao,
                ImagemUrl = EscolherImagem(animal.FotoPrincipalUrl, animal.FotoPrincipalLarguras),
                ImagemAlt = animal.FotoPrincipalUrl is null ? null : $"Foto de {animal.Nome}",
                Caminho = $"/animais/{animal.Id}"
            };
        }

        /// <summary>
        /// Prévia geral do site (home e demais páginas públicas): nome da ONG e imagem padrão.
        /// </summary>
        /// <remarks>
        /// O <c>og:url</c> é sempre a raiz: o caminho de origem não vem para a API — no
        /// questionário ele carrega o token do link, que nunca pode entrar numa URL da API
        /// (telemetria).
        /// </remarks>
        /// <returns>A prévia geral.</returns>
        public async Task<PreviaCompartilhamentoDto> ObterPreviaSiteAsync()
        {
            var nomeOng = await ObterNomeOngAsync();
            return new PreviaCompartilhamentoDto
            {
                NomeOng = nomeOng,
                Titulo = nomeOng,
                Descricao = $"Conheça os animais disponíveis para adoção na {nomeOng} e as outras formas de ajudar.",
                Caminho = "/"
            };
        }

        /// <summary>
        /// Escolhe a versão da foto para a prévia: a maior da escada responsiva que não passe de
        /// <see cref="LarguraMaximaImagem"/>. Foto fora da escada (externa, sem larguras) vai como está.
        /// </summary>
        /// <param name="url">URL da maior versão (<c>{guid}-{largura}.webp</c>).</param>
        /// <param name="larguras">Larguras que existem para a foto.</param>
        /// <returns>URL escolhida, ou <c>null</c> sem foto.</returns>
        public static string? EscolherImagem(string? url, int[]? larguras)
        {
            if (string.IsNullOrWhiteSpace(url))
                return null;

            var escada = EscadaFoto().Match(url);
            if (!escada.Success || larguras is not { Length: > 0 })
                return url;

            var largura = larguras.Where(l => l <= LarguraMaximaImagem).DefaultIfEmpty(larguras.Min()).Max();
            return $"{escada.Groups[1].Value}-{largura}.webp";
        }

        /// <summary>
        /// Junta os espaços/quebras de linha e corta a descrição numa palavra inteira.
        /// </summary>
        private static string Resumir(string? texto)
        {
            if (string.IsNullOrWhiteSpace(texto))
                return string.Empty;

            var limpo = Espacos().Replace(texto, " ").Trim();
            if (limpo.Length <= TamanhoMaximoDescricao)
                return limpo;

            var corte = limpo.LastIndexOf(' ', TamanhoMaximoDescricao - 1);
            if (corte < TamanhoMaximoDescricao / 2)
                corte = TamanhoMaximoDescricao - 1;
            return limpo[..corte].TrimEnd(' ', ',', ';', '.', '-') + "…";
        }

        private async Task<string> ObterNomeOngAsync()
        {
            var configuracao = await _configuracao.ObterPublicaAsync();
            return string.IsNullOrWhiteSpace(configuracao?.NomeOng) ? NomeOngPadrao : configuracao.NomeOng;
        }

        [GeneratedRegex(@"^(/uploads/.+)-\d+\.webp$", RegexOptions.IgnoreCase)]
        private static partial Regex EscadaFoto();

        [GeneratedRegex(@"\s+")]
        private static partial Regex Espacos();
    }
}
