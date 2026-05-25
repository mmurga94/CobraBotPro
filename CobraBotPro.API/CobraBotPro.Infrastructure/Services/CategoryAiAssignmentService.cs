using System.Diagnostics;
using System.Text.Json;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Logging;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;
using Microsoft.SemanticKernel.Connectors.OpenAI;

namespace CobraBotPro.Infrastructure.Services;

internal class CategoryAiAssignmentService(
    Kernel kernel,
    ILogger<CategoryAiAssignmentService> logger) : ICategoryAiAssignmentService
{
    private static readonly string[] PreferredPalette =
    [
        "#f43f5e", "#fb923c", "#facc15", "#4ade80",
        "#2dd4bf", "#38bdf8", "#60a5fa", "#818cf8",
        "#c084fc", "#e879f9", "#f472b6", "#fb7185",
        "#34d399", "#a3e635",
    ];

    private const string FallbackIcon = "pricetag";

    public async Task<CategoryAssignment> AssignAsync(
        string categoryName,
        IReadOnlyList<string> availableIcons,
        IReadOnlyList<string> existingColors,
        IReadOnlyList<string> existingIcons,
        CancellationToken cancellationToken = default)
    {
        var fallbackColor = ChooseFallbackColor(existingColors);

        if (string.IsNullOrWhiteSpace(categoryName) || availableIcons.Count == 0)
        {
            return new CategoryAssignment(FallbackIcon, fallbackColor);
        }

        try
        {
            var prompt = BuildPrompt(categoryName, availableIcons, existingColors, existingIcons);
            var chat = kernel.GetRequiredService<IChatCompletionService>();

            var settings = new OpenAIPromptExecutionSettings
            {
                ResponseFormat = "json_object"
            };

            var history = new ChatHistory();
            history.AddSystemMessage("Sos un asistente que asigna icono y color a categorías de gastos personales. Respondés ÚNICAMENTE con JSON válido.");
            history.AddUserMessage(prompt);

            var sw = Stopwatch.StartNew();
            var response = await chat.GetChatMessageContentAsync(history, settings, kernel: kernel, cancellationToken: cancellationToken);
            sw.Stop();
            logger.LogInformation("AI category assignment LLM call took {ElapsedMs}ms for category {Category}", sw.ElapsedMilliseconds, categoryName);

            var raw = response.Content ?? string.Empty;

            if (TryParseAssignment(raw, availableIcons, out var assignment))
            {
                logger.LogInformation("AI assigned icon={Icon} color={Color} for category {Category}",
                    assignment.Icon, assignment.Color, categoryName);
                return assignment;
            }

            logger.LogWarning("AI returned invalid assignment for {Category}. Raw: {Raw}", categoryName, raw);
            return new CategoryAssignment(FallbackIcon, fallbackColor);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "AI assignment failed for category {Category}. Using fallback.", categoryName);
            return new CategoryAssignment(FallbackIcon, fallbackColor);
        }
    }

    private static string BuildPrompt(
        string categoryName,
        IReadOnlyList<string> availableIcons,
        IReadOnlyList<string> existingColors,
        IReadOnlyList<string> existingIcons)
    {
        var iconList = JsonSerializer.Serialize(availableIcons);
        var paletteList = JsonSerializer.Serialize(PreferredPalette);
        var usedColorList = JsonSerializer.Serialize(existingColors);
        var usedIconList = JsonSerializer.Serialize(existingIcons);

        return $$"""
Categoría: "{{categoryName}}"

Iconos disponibles (lista de Ionicons válidos — DEBES elegir uno que exista LITERALMENTE en esta lista):
{{iconList}}

Paleta preferida (hex):
{{paletteList}}

Colores ya usados (NO uses ninguno de estos):
{{usedColorList}}

Iconos ya usados (evitalos si es posible — si encontrás otro relevante, preferí ese):
{{usedIconList}}

Devolvé JSON con este formato exacto:
{"icon": "<nombre>", "color": "<#hex>"}

Reglas:
- "icon" debe ser un string presente literalmente en la lista de iconos disponibles. Si dudás, elegí "pricetag".
- Preferí variantes sin sufijo (sin "-outline", "-sharp") salvo que sean claramente más representativas del concepto.
- Evitá repetir iconos ya usados. Si la categoría es muy específica y un icono usado es el ÚNICO realmente representativo, está bien repetir.
- "color" debe ser un hex de la paleta preferida que NO esté en los colores ya usados.
- Si todos los 14 colores de la paleta ya están usados, generá un nuevo hex armonioso variando matiz/luminancia.
""";
    }

    private static bool TryParseAssignment(string raw, IReadOnlyList<string> availableIcons, out CategoryAssignment assignment)
    {
        assignment = default!;

        try
        {
            using var doc = JsonDocument.Parse(raw);
            var root = doc.RootElement;

            if (!root.TryGetProperty("icon", out var iconEl) || iconEl.ValueKind != JsonValueKind.String) return false;
            if (!root.TryGetProperty("color", out var colorEl) || colorEl.ValueKind != JsonValueKind.String) return false;

            var icon = iconEl.GetString() ?? string.Empty;
            var color = colorEl.GetString() ?? string.Empty;

            if (string.IsNullOrWhiteSpace(icon) || !availableIcons.Contains(icon)) return false;
            if (!IsValidHex(color)) return false;

            assignment = new CategoryAssignment(icon, color);
            return true;
        }
        catch (JsonException)
        {
            return false;
        }
    }

    private static bool IsValidHex(string color)
    {
        if (string.IsNullOrEmpty(color) || color.Length != 7 || color[0] != '#') return false;
        for (var i = 1; i < color.Length; i++)
        {
            var c = color[i];
            var isHex = (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
            if (!isHex) return false;
        }
        return true;
    }

    private static string ChooseFallbackColor(IReadOnlyList<string> existingColors)
    {
        var usedSet = new HashSet<string>(existingColors, StringComparer.OrdinalIgnoreCase);
        var available = PreferredPalette.FirstOrDefault(c => !usedSet.Contains(c));
        return available ?? PreferredPalette[Random.Shared.Next(PreferredPalette.Length)];
    }
}
