using System.Diagnostics;
using System.Text.Json;
using CobraBotPro.Application.Services;
using CobraBotPro.Infrastructure.AgentManagement;
using Microsoft.Extensions.Logging;
using OpenAI;
using OpenAI.Chat;

namespace CobraBotPro.Infrastructure.Services;

internal class CategoryAiAssignmentService(
    OpenAIClient client,
    ILogger<CategoryAiAssignmentService> logger) : ICategoryAiAssignmentService
{
    private static readonly string[] PreferredPalette =
    [
        "#f43f5e", "#fb923c", "#facc15", "#4ade80",
        "#2dd4bf", "#38bdf8", "#60a5fa", "#818cf8",
        "#c084fc", "#e879f9", "#f472b6", "#fb7185",
        "#34d399", "#a3e635",
    ];

    private static readonly string[] VariantSuffixes = ["-outline", "-sharp"];
    private static readonly string[] LegacyPrefixes = ["ionicons-", "ion-", "ios-", "md-"];

    internal const string FallbackIcon = "pricetag";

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
            var candidateIcons = CandidateIcons(availableIcons);
            ChatClient chatClient = client.GetChatClient(LLMModels.Gpt4_1Mini);

            var messages = new List<ChatMessage>
            {
                ChatMessage.CreateSystemMessage("Sos un asistente que asigna icono y color a categorías de gastos personales. Respondés ÚNICAMENTE con JSON válido."),
                ChatMessage.CreateUserMessage(BuildPrompt(categoryName, candidateIcons, existingColors, existingIcons)),
            };

            var options = new ChatCompletionOptions
            {
                ResponseFormat = ChatResponseFormat.CreateJsonObjectFormat(),
            };

            var sw = Stopwatch.StartNew();
            ChatCompletion response = await chatClient.CompleteChatAsync(messages, options, cancellationToken);
            sw.Stop();
            logger.LogInformation("AI category assignment LLM call took {ElapsedMs}ms for category {Category}", sw.ElapsedMilliseconds, categoryName);

            var raw = response.Content.Count > 0 ? response.Content[0].Text : string.Empty;

            var icon = PickIcon(raw, availableIcons);
            var color = PickColor(raw, existingColors) ?? fallbackColor;

            if (icon is null)
            {
                logger.LogWarning("AI returned no valid icon for {Category}. Raw: {Raw}", categoryName, raw);
                icon = FallbackIcon;
            }

            logger.LogInformation("AI assigned icon={Icon} color={Color} for category {Category}", icon, color, categoryName);
            return new CategoryAssignment(icon, color);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "AI assignment failed for category {Category}. Using fallback.", categoryName);
            return new CategoryAssignment(FallbackIcon, fallbackColor);
        }
    }

    private static string BuildPrompt(
        string categoryName,
        IReadOnlyList<string> candidateIcons,
        IReadOnlyList<string> existingColors,
        IReadOnlyList<string> existingIcons)
    {
        var iconList = JsonSerializer.Serialize(candidateIcons);
        var paletteList = JsonSerializer.Serialize(PreferredPalette);
        var usedColorList = JsonSerializer.Serialize(existingColors);
        var usedIconList = JsonSerializer.Serialize(existingIcons);

        return $$"""
Categoría: "{{categoryName}}"

Primero pensá qué representa el nombre (puede ser un rubro, un lugar, una persona o un familiar, una mascota, una marca, un apodo).
Después elegí el icono que mejor lo dibuje.

Iconos disponibles (nombres de Ionicons; elegí SOLO nombres que existan literalmente en esta lista):
{{iconList}}

Paleta preferida (hex):
{{paletteList}}

Colores ya usados (NO uses ninguno de estos):
{{usedColorList}}

Iconos ya usados (evitalos si hay otro igual de representativo):
{{usedIconList}}

Devolvé JSON con este formato exacto:
{"icons": ["<mejor>", "<segunda opción>", "<tercera opción>"], "color": "<#hex>"}

Reglas:
- "icons" son 3 nombres DISTINTOS de la lista, ordenados del más al menos representativo.
- NUNCA uses "pricetag" ni "pricetags": es el icono genérico que se muestra cuando no se asignó nada. Siempre hay algo mejor.
- Personas y familiares: "Mamá", "Abuela", "Novia", "Tía" → "woman", "female", "heart", "people"; "Papá", "Abuelo", "Novio" → "man", "male", "person", "people"; "Hijos", "Familia" → "people", "happy", "heart".
- Mascotas → "paw"; nombres de marcas con logo en la lista → el "logo-..." correspondiente.
- Evitá repetir iconos ya usados. Si un icono usado es el ÚNICO realmente representativo, está bien repetirlo.
- "color" debe ser un hex de la paleta preferida que NO esté en los colores ya usados.
- Si todos los colores de la paleta ya están usados, generá un nuevo hex armonioso variando matiz/luminancia.
""";
    }

    // The app sends every Ionicon (~1300) and most come in three variants (x, x-outline, x-sharp).
    // Offering only one variant per glyph keeps the prompt short enough for the model to actually read it.
    internal static IReadOnlyList<string> CandidateIcons(IReadOnlyList<string> availableIcons)
    {
        var available = new HashSet<string>(availableIcons);
        return availableIcons
            .Where(icon => !VariantSuffixes.Any(suffix =>
                icon.EndsWith(suffix, StringComparison.Ordinal) && available.Contains(icon[..^suffix.Length])))
            .Distinct()
            .ToList();
    }

    internal static string? PickIcon(string raw, IReadOnlyList<string> availableIcons)
    {
        var proposals = ReadIconProposals(raw);
        var resolved = proposals
            .Select(p => ResolveIcon(p, availableIcons))
            .OfType<string>()
            .ToList();

        return resolved.FirstOrDefault(i => !IsGeneric(i)) ?? resolved.FirstOrDefault();
    }

    internal static string? ResolveIcon(string proposal, IReadOnlyList<string> availableIcons)
    {
        var name = proposal.Trim().ToLowerInvariant().Replace('_', '-').Replace(' ', '-');
        foreach (var prefix in LegacyPrefixes)
        {
            if (name.StartsWith(prefix, StringComparison.Ordinal)) name = name[prefix.Length..];
        }

        if (name.Length == 0) return null;
        if (availableIcons.Contains(name)) return name;

        foreach (var suffix in VariantSuffixes)
        {
            if (name.EndsWith(suffix, StringComparison.Ordinal) && availableIcons.Contains(name[..^suffix.Length]))
                return name[..^suffix.Length];
            if (availableIcons.Contains(name + suffix))
                return name + suffix;
        }

        return null;
    }

    private static List<string> ReadIconProposals(string raw)
    {
        var proposals = new List<string>();
        try
        {
            using var doc = JsonDocument.Parse(raw);
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object) return proposals;

            if (root.TryGetProperty("icons", out var iconsEl) && iconsEl.ValueKind == JsonValueKind.Array)
            {
                proposals.AddRange(iconsEl.EnumerateArray()
                    .Where(e => e.ValueKind == JsonValueKind.String)
                    .Select(e => e.GetString()!));
            }

            if (root.TryGetProperty("icon", out var iconEl) && iconEl.ValueKind == JsonValueKind.String)
            {
                proposals.Add(iconEl.GetString()!);
            }
        }
        catch (JsonException)
        {
        }

        return proposals;
    }

    private static string? PickColor(string raw, IReadOnlyList<string> existingColors)
    {
        try
        {
            using var doc = JsonDocument.Parse(raw);
            if (doc.RootElement.ValueKind == JsonValueKind.Object
                && doc.RootElement.TryGetProperty("color", out var colorEl)
                && colorEl.ValueKind == JsonValueKind.String)
            {
                var color = colorEl.GetString()!.Trim();
                if (IsValidHex(color) && !existingColors.Contains(color, StringComparer.OrdinalIgnoreCase))
                    return color;
            }
        }
        catch (JsonException)
        {
        }

        return null;
    }

    private static bool IsGeneric(string icon) => icon.StartsWith("pricetag", StringComparison.Ordinal);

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
