using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text.Json;
using CobraBotPro.Application.Services;
using CobraBotPro.Infrastructure.AgentManagement;
using Microsoft.Extensions.Logging;
using OpenAI;
using OpenAI.Chat;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class ExpenseImageExtractorService(
    OpenAIClient client,
    ILogger<ExpenseImageExtractorService> logger) : IExpenseImageExtractorService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<IEnumerable<ExtractedExpenseItem>> ExtractAsync(Stream imageStream, string contentType, string localCurrency = "PEN")
    {
        var imageData = await BinaryData.FromStreamAsync(imageStream);

        ChatClient chatClient = client.GetChatClient(LLMModels.Gpt4_1Mini);

        string timeZoneId = RuntimeInformation.IsOSPlatform(OSPlatform.Windows)
            ? "SA Pacific Standard Time"
            : "America/Lima";
        TimeZoneInfo peruZone = TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
        DateTime today = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, peruZone);

        var messages = new List<ChatMessage>
        {
            ChatMessage.CreateSystemMessage($$"""
                Eres un extractor de movimientos bancarios desde imágenes.
                Extrae todos los movimientos o gastos que aparecen en la imagen.
                Devuelve ÚNICAMENTE un JSON array con el siguiente formato, sin markdown ni texto extra:
                [{"description":"descripción del movimiento","amount":99.99,"date":"YYYY-MM-DD","currency":"{{localCurrency}}"}]
                La moneda local del usuario es {{localCurrency}}.
                Usa "USD" solo si ves explícitamente "USD", "US$", "DOLLAR" o "DÓLAR".
                Para cualquier otro símbolo "$" sin contexto claro de dólar americano, usa "{{localCurrency}}".
                Si ves el símbolo propio de {{localCurrency}} (S/ para PEN, R$ para BRL, etc.), usa "{{localCurrency}}".
                Si no puedes determinar la moneda, usa "{{localCurrency}}".
                La fecha de hoy es {{today:yyyy-MM-dd}}.
                Si la imagen muestra "Hoy", usa la fecha de hoy.
                Si muestra "Ayer", usa el día anterior a hoy.
                Si solo aparece día y mes sin año, usa el año de hoy.
                Si no hay movimientos claros, devuelve un array vacío: []
                """),
            ChatMessage.CreateUserMessage(
                ChatMessageContentPart.CreateImagePart(imageData, contentType),
                ChatMessageContentPart.CreateTextPart("Extrae los gastos de esta imagen.")
            )
        };

        var sw = Stopwatch.StartNew();
        ChatCompletion response = await chatClient.CompleteChatAsync(messages);
        sw.Stop();

        var json = response.Content[0].Text;
        var items = JsonSerializer.Deserialize<List<ExtractedExpenseItemRaw>>(json, JsonOptions) ?? [];

        logger.LogInformation("Expense image extraction LLM call took {ElapsedMs}ms, extracted {Count} item(s)", sw.ElapsedMilliseconds, items.Count);

        return items.Select(i => new ExtractedExpenseItem(i.Description, Math.Abs(i.Amount), ParseDate(i.Date), i.Currency ?? localCurrency));
    }

    private static DateTime ParseDate(string date)
    {
        if (DateTime.TryParse(date, out var result))
            return result;
        return DateTime.Now;
    }

    private record ExtractedExpenseItemRaw(string Description, decimal Amount, string Date, string? Currency);
}
