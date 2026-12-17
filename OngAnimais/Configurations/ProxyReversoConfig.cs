using Microsoft.AspNetCore.HttpOverrides;

namespace OngAnimais.Configurations
{
    /// <summary>
    /// Extensão para rodar a API atrás de um proxy reverso (Caddy, túnel da Cloudflare, nginx).
    /// Liga com <c>ProxyReverso:Habilitado=true</c> — o compose de produção liga; o
    /// desenvolvimento local (API acessada direto) fica como sempre foi.
    /// </summary>
    /// <remarks>
    /// Atrás de um proxy, a conexão que chega à API é a do proxy: sem isto, o rate limit do
    /// login contaria todo mundo como um cliente só (o IP do proxy) e a auditoria gravaria esse
    /// IP. O proxy informa o IP real em <c>X-Forwarded-For</c> e o esquema original (https) em
    /// <c>X-Forwarded-Proto</c>, e este middleware aplica os dois ao <c>HttpContext</c>.
    /// Só aceita esses cabeçalhos vindos de rede privada (a rede interna do Docker) e lê só o
    /// último salto: o Caddy reescreve <c>X-Forwarded-For</c> com o IP real já resolvido —
    /// ver <c>frontend/Caddyfile</c>. Cabeçalho forjado por quem chama a API de fora é ignorado.
    /// </remarks>
    public static class ProxyReversoConfig
    {
        /// <summary>
        /// Faixas de rede privada aceitas como proxy (rede interna do Docker e da máquina).
        /// </summary>
        private static readonly string[] RedesPrivadas =
        [
            "10.0.0.0/8",
            "172.16.0.0/12",
            "192.168.0.0/16",
            "fc00::/7"
        ];

        /// <summary>
        /// Indica se a API está configurada para rodar atrás de um proxy reverso.
        /// </summary>
        /// <param name="configuration">Configuração da aplicação.</param>
        /// <returns><c>true</c> quando <c>ProxyReverso:Habilitado</c> está ligado.</returns>
        public static bool ProxyReversoHabilitado(this IConfiguration configuration) =>
            configuration.GetValue("ProxyReverso:Habilitado", false);

        /// <summary>
        /// Registra as opções de Forwarded Headers (só tem efeito se habilitado).
        /// </summary>
        /// <param name="services">Coleção de serviços.</param>
        /// <param name="configuration">Configuração da aplicação.</param>
        /// <returns>Coleção de serviços.</returns>
        public static IServiceCollection AddProxyReversoConfiguration(this IServiceCollection services, IConfiguration configuration)
        {
            if (!configuration.ProxyReversoHabilitado())
                return services;

            services.Configure<ForwardedHeadersOptions>(options =>
            {
                options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
                // Um salto só: o do Caddy, que já entrega o IP real do visitante.
                options.ForwardLimit = 1;
                // Loopback continua confiável (padrão) + as redes privadas.
                foreach (var rede in RedesPrivadas)
                    options.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(rede));
            });

            return services;
        }

        /// <summary>
        /// Aplica os Forwarded Headers no pipeline. Precisa ser o primeiro middleware — antes do
        /// rate limiter, da autenticação e de qualquer coisa que leia o IP ou o esquema.
        /// </summary>
        /// <param name="app">Aplicação.</param>
        /// <returns>A aplicação.</returns>
        public static WebApplication UseProxyReverso(this WebApplication app)
        {
            if (app.Configuration.ProxyReversoHabilitado())
                app.UseForwardedHeaders();

            return app;
        }
    }
}
