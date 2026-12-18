using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Application.SplitTemplateServices.Common;

public record SplitTemplatePartInput(int DebtorId, decimal Amount);

/// <summary>Lo que se manda al crear o cambiar una plantilla de reparto.</summary>
public record SplitTemplateInput
{
    public string Name { get; init; } = string.Empty;
    public string? ConsumptionDescription { get; init; }
    public decimal MyAmount { get; init; }
    public IReadOnlyList<SplitTemplatePartInput> Parts { get; init; } = [];
}

/// <summary>Una plantilla lista para guardar: el nombre recortado y los montos redondeados a centavos.</summary>
public record ValidSplitTemplate(
    string Name,
    string? ConsumptionDescription,
    decimal MyAmount,
    IReadOnlyList<(int DebtorId, decimal Amount)> Parts);

public static class SplitTemplateValidator
{
    /// <summary>El motivo, para mostrárselo al usuario, o la plantilla normalizada.</summary>
    public static async Task<(string? Error, ValidSplitTemplate? Template)> ValidateAsync(
        SplitTemplateInput input,
        IDebtorRepository debtorRepository)
    {
        string name = input.Name.Trim();
        if (name.Length == 0)
            return ("Ponle un nombre a la plantilla.", null);
        if (name.Length > SplitTemplate.NameMaxLength)
            return ($"El nombre puede tener hasta {SplitTemplate.NameMaxLength} caracteres.", null);

        decimal myAmount = Math.Round(input.MyAmount, 2);
        if (myAmount < 0)
            return ("Tu parte no puede ser negativa.", null);

        if (input.Parts.Count == 0)
            return ("Agrega al menos a una persona que te deba.", null);
        if (input.Parts.Count > SplitTemplate.MaxParts)
            return ($"Una plantilla puede tener hasta {SplitTemplate.MaxParts} personas.", null);
        if (input.Parts.Select(p => p.DebtorId).Distinct().Count() != input.Parts.Count)
            return ("Cada persona va una sola vez.", null);

        var parts = input.Parts.Select(p => (p.DebtorId, Amount: Math.Round(p.Amount, 2))).ToList();
        if (parts.Any(p => p.Amount <= 0))
            return ("Lo de cada persona tiene que ser mayor que 0.", null);

        // Solo los deudores del usuario (el repositorio filtra por usuario).
        HashSet<int> own = (await debtorRepository.GetDebtorsAsync()).Select(d => d.Id).ToHashSet();
        if (parts.Any(p => !own.Contains(p.DebtorId)))
            return ("Alguna de las personas ya no está en \"Me deben\".", null);

        string? consumption = input.ConsumptionDescription?.Trim();
        if (string.IsNullOrEmpty(consumption))
            consumption = null;
        else if (consumption.Length > SplitTemplate.ConsumptionDescriptionMaxLength)
            consumption = consumption[..SplitTemplate.ConsumptionDescriptionMaxLength];

        return (null, new ValidSplitTemplate(name, consumption, myAmount, parts));
    }
}
