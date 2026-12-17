using System.ComponentModel.DataAnnotations;
using OngAnimais.Enums;

namespace OngAnimais.DTOs
{
    /// <summary>
    /// DTO para atualização das configurações da ONG (uso administrativo — exige perfil Admin).
    /// Substitui a configuração inteira (PUT): todos os campos obrigatórios precisam vir —
    /// booleanos e números são <c>Nullable</c> + <c>[Required]</c> de propósito, para que um
    /// campo esquecido dê 400 em vez de virar <c>false</c>/<c>0</c> (ex.: pausar as adoções).
    /// Textos opcionais vazios são gravados como nulo (o item some do site).
    /// </summary>
    public class ConfiguracaoOngUpdateDto
    {
        /// <summary>
        /// Padrão de URL de imagem aceita: HTTPS absoluta ou arquivo enviado à própria API.
        /// </summary>
        private const string PadraoUrlImagem = @"^(https://\S+|/uploads/[A-Za-z0-9/_.-]+)$";

        private const string MensagemUrlImagem =
            "A URL da imagem deve começar com \"https://\" ou ser um arquivo enviado (\"/uploads/...\").";

        // ---------- Identidade ----------

        /// <summary>
        /// Nome da ONG exibido no cabeçalho, rodapé e títulos das páginas.
        /// </summary>
        [Required(ErrorMessage = "O nome da ONG é obrigatório.")]
        [StringLength(150, ErrorMessage = "O nome da ONG deve ter no máximo 150 caracteres.")]
        public string NomeOng { get; set; } = string.Empty;

        /// <summary>
        /// URL da foto de reserva (animal sem foto / vitrine vazia).
        /// </summary>
        [StringLength(500, ErrorMessage = "A URL da imagem padrão deve ter no máximo 500 caracteres.")]
        [RegularExpression(PadraoUrlImagem, ErrorMessage = MensagemUrlImagem)]
        public string? ImagemPadraoUrl { get; set; }

        // ---------- Contato ----------

        /// <summary>
        /// WhatsApp em formato internacional, só dígitos — DDI + DDD + número (ex.: 5511999999999).
        /// </summary>
        [RegularExpression("^[0-9]{10,15}$", ErrorMessage = "O WhatsApp deve ter só números, com DDI e DDD (ex.: 5511999999999).")]
        public string? Whatsapp { get; set; }

        /// <summary>
        /// Usuário do Instagram (com ou sem "@" — é gravado sem).
        /// </summary>
        [RegularExpression("^@?[A-Za-z0-9._]{1,30}$", ErrorMessage = "Usuário do Instagram inválido (ex.: @minhaong).")]
        public string? Instagram { get; set; }

        /// <summary>
        /// Email público de contato. O formato é validado no módulo depois de normalizar
        /// (<c>[EmailAddress]</c> recusaria a string vazia que um campo em branco envia).
        /// </summary>
        [StringLength(255, ErrorMessage = "O email de contato deve ter no máximo 255 caracteres.")]
        public string? EmailContato { get; set; }

        /// <summary>
        /// Endereço do abrigo, em uma linha.
        /// </summary>
        [StringLength(255, ErrorMessage = "O endereço deve ter no máximo 255 caracteres.")]
        public string? Endereco { get; set; }

        /// <summary>
        /// Horário de atendimento (ex.: "Terça a domingo, das 9h às 17h").
        /// </summary>
        [StringLength(150, ErrorMessage = "O horário de atendimento deve ter no máximo 150 caracteres.")]
        public string? HorarioAtendimento { get; set; }

        /// <summary>
        /// Parágrafo da seção de contato da home.
        /// </summary>
        [StringLength(1000, ErrorMessage = "O texto de contato deve ter no máximo 1000 caracteres.")]
        public string? TextoContato { get; set; }

        /// <summary>
        /// Mensagem pré-preenchida dos links do WhatsApp.
        /// </summary>
        [StringLength(500, ErrorMessage = "A mensagem do WhatsApp deve ter no máximo 500 caracteres.")]
        public string? MensagemWhatsapp { get; set; }

        // ---------- Animais ----------

        /// <summary>
        /// Espécies em que o campo "porte" é usado (pode ser vazia — ex.: ONG só de gatos).
        /// </summary>
        [Required(ErrorMessage = "As espécies com porte são obrigatórias (envie uma lista vazia para nenhuma).")]
        public List<EspecieAnimal>? EspeciesComPorte { get; set; }

        /// <summary>
        /// Exibe o selo "castrado" na página pública.
        /// </summary>
        [Required(ErrorMessage = "Informe se o selo \"castrado\" é exibido.")]
        public bool? ExibirCastrado { get; set; }

        /// <summary>
        /// Exibe o selo "vermifugado" na página pública.
        /// </summary>
        [Required(ErrorMessage = "Informe se o selo \"vermifugado\" é exibido.")]
        public bool? ExibirVermifugado { get; set; }

        // ---------- Adoção ----------

        /// <summary>
        /// Se o animal aceita várias candidaturas pendentes (falso = a 1ª já reserva o animal).
        /// </summary>
        [Required(ErrorMessage = "Informe se o animal aceita várias candidaturas.")]
        public bool? MultiplasCandidaturas { get; set; }

        /// <summary>
        /// Se as demais candidaturas pendentes são recusadas automaticamente ao concluir uma adoção.
        /// </summary>
        [Required(ErrorMessage = "Informe se as candidaturas pendentes são recusadas ao concluir uma adoção.")]
        public bool? RecusarPendentesAoConcluir { get; set; }

        /// <summary>
        /// Status do animal devolvido: <c>EmTratamento</c> (triagem) ou <c>Disponivel</c>.
        /// </summary>
        [Required(ErrorMessage = "O status do animal devolvido é obrigatório.")]
        public StatusAnimal? StatusAnimalDevolvido { get; set; }

        /// <summary>
        /// Se o telefone é obrigatório no formulário de candidatura.
        /// </summary>
        [Required(ErrorMessage = "Informe se o telefone é obrigatório na candidatura.")]
        public bool? TelefoneObrigatorio { get; set; }

        /// <summary>
        /// Texto de consentimento (LGPD) exibido no formulário de candidatura (vazio = sem aviso).
        /// </summary>
        [StringLength(1000, ErrorMessage = "O texto de consentimento deve ter no máximo 1000 caracteres.")]
        public string? TextoConsentimento { get; set; }

        /// <summary>
        /// Exibe o botão "Falar no WhatsApp" na página do animal.
        /// </summary>
        [Required(ErrorMessage = "Informe se o botão do WhatsApp aparece na página do animal.")]
        public bool? ExibirWhatsappAnimal { get; set; }

        // ---------- Módulos do painel ----------

        /// <summary>
        /// Se o módulo de vacinas está ligado.
        /// </summary>
        [Required(ErrorMessage = "Informe se o módulo de vacinas está ligado.")]
        public bool? ModuloVacinas { get; set; }

        /// <summary>
        /// Janela (dias) do alerta de próximas doses no dashboard (1–365).
        /// </summary>
        [Required(ErrorMessage = "Os dias do alerta de vacina são obrigatórios.")]
        [Range(1, 365, ErrorMessage = "Os dias do alerta de vacina devem ser entre 1 e 365.")]
        public int? DiasAlertaVacina { get; set; }
    }
}
