using System.Text.Json;
using CobraBotPro.Application.Services;
using CobraBotPro.Infrastructure.AgentManagement;
using Microsoft.Extensions.Logging;
using OpenAI;
using OpenAI.Chat;

namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

/// <summary>
/// Respaldo para cuando ninguna plantilla reconoce el correo (banco nuevo o cambio de formato).
/// </summary>
internal class LlmBankEmailParser(OpenAIClient client, ILogger<LlmBankEmailParser> logger)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<ParsedBankTransaction?> ParseAsync(
        string from,
        string subject,
        string body,
        string localCurrency,
        DateTime receivedAt,
        CancellationToken cancellationToken)
    {
        ChatClient chatClient = client.GetChatClient(LLMModels.Gpt4_1Mini);

        var messages = new List<ChatMessage>
        {
            ChatMessage.CreateSystemMessage($$"""
                Eres un extractor de movimientos bancarios desde correos de notificación.
                Devuelve ÚNICAMENTE un objeto JSON con este formato:
                {"isExpense":true,"description":"nombre del comercio o destinatario","amount":99.99,"date":"YYYY-MM-DD","time":"HH:mm","currency":"{{localCurrency}}"}

                "isExpense" debe ser false (y el resto de campos vacíos o en cero) cuando el correo NO
                representa una salida de dinero: extornos, anulaciones, reversas, devoluciones, abonos,
                dinero recibido, códigos de verificación, claves temporales, estados de cuenta,
                avisos de vencimiento o promociones.

                También es false cuando el dinero se movió entre cuentas del mismo titular: pagar tu
                propia tarjeta de crédito, transferencias entre cuentas propias, "pago de tarjeta
                propia", "pagar tarjetas propias". Ese dinero no es un gasto nuevo, porque los
                consumos de esa tarjeta ya se registraron uno por uno cuando ocurrieron.

                "isExpense" es true para consumos y compras con tarjeta, pagos de servicios,
                retiros de efectivo, transferencias enviadas a terceros y Yape/Plin enviados.
                Ojo: un correo puede decir "pago a tu tarjeta" en el asunto y aun así ser un cobro
                de un comercio; si nombra un comercio o establecimiento, es un gasto.

                "description" es el comercio, empresa o persona que recibió el dinero. Sin montos ni fechas.
                "amount" es un número positivo, sin símbolo de moneda ni separadores de miles.
                La moneda local del usuario es {{localCurrency}}.
                Usa "USD" solo si ves explícitamente "USD", "US$", "DOLLAR" o "DÓLAR".
                Para cualquier otro símbolo "$" sin contexto claro de dólar americano, usa "{{localCurrency}}".
                Si no puedes determinar la moneda, usa "{{localCurrency}}".
                El correo se recibió el {{receivedAt:yyyy-MM-dd}}. Si el correo no indica una fecha
                de operación, usa esa. Si solo aparece día y mes, usa el año de esa fecha.
                "time" es la hora de la operación en formato de 24 horas, solo si el correo la dice; si no, null.
                """),
            ChatMessage.CreateUserMessage($"De: {from}\nAsunto: {subject}\n\n{Truncate(body)}"),
        };

        var options = new ChatCompletionOptions { ResponseFormat = ChatResponseFormat.CreateJsonObjectFormat() };

        ChatCompletion response = await chatClient.CompleteChatAsync(messages, options, cancellationToken);
        var json = response.Content[0].Text;

        var raw = JsonSerializer.Deserialize<ParsedRaw>(json, JsonOptions);
        if (raw is null) return null;

        if (!raw.IsExpense)
            return new ParsedBankTransaction(false, string.Empty, 0, receivedAt, localCurrency, null);

        if (raw.Amount <= 0 || string.IsNullOrWhiteSpace(raw.Description))
        {
            logger.LogWarning("El LLM marcó el correo como gasto pero devolvió monto o descripción vacíos.");
            return null;
        }

        var date = DateTime.TryParse(raw.Date, out var parsedDate) ? parsedDate : receivedAt;
        TimeOnly? time = TimeOnly.TryParseExact(raw.Time, ["HH:mm", "H:mm", "HH:mm:ss"], out var parsedTime)
            ? new TimeOnly(parsedTime.Hour, parsedTime.Minute)
            : null;

        return new ParsedBankTransaction(
            true, raw.Description.Trim(), Math.Abs(raw.Amount), date, raw.Currency ?? localCurrency, null, Time: time);
    }

    // Los correos de banco son cortos; el recorte solo acota el costo ante uno con mucho HTML residual.
    private static string Truncate(string body)
        => body.Length <= 4000 ? body : body[..4000];

    private record ParsedRaw(bool IsExpense, string? Description, decimal Amount, string? Date, string? Currency, string? Time);
}
