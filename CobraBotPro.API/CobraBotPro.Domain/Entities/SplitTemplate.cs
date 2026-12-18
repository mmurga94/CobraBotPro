using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Cómo se reparte un consumo que se paga entre varios (p. ej. el seguro de la mamá: S/100 lo pone el usuario y
/// S/200 cada hermano). Al anotarlo como "Me lo deben", lo del usuario queda como su gasto y lo de cada uno, como
/// una deuda en "Me deben". Si el consumo cambia de monto, la app lo reparte en la misma proporción.
/// </summary>
public class SplitTemplate : IHasUserId
{
    /// <summary>El de la descripción de una deuda (`AccountsReceivable`): el nombre se usa como "por qué te deben".</summary>
    public const int NameMaxLength = 60;
    public const int ConsumptionDescriptionMaxLength = 200;
    public const int MaxParts = 20;

    private SplitTemplate() { }

    private readonly List<SplitTemplatePart> _parts = [];

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    /// <summary>Lo que se ve en la lista; también es el "por qué te deben" de las deudas.</summary>
    public string Name { get; private set; } = string.Empty;

    /// <summary>
    /// La descripción del consumo con el que se guardó (p. ej. "PACIFICO SEGUROS"): cuando llega otro igual, la app
    /// la propone sola.
    /// </summary>
    public string? ConsumptionDescription { get; private set; }

    /// <summary>La parte del usuario (lo que queda como su gasto); 0 si no pone nada.</summary>
    public decimal MyAmount { get; private set; }

    public IReadOnlyCollection<SplitTemplatePart> Parts => _parts.AsReadOnly();

    public static SplitTemplate Create(
        string name,
        string? consumptionDescription,
        decimal myAmount,
        IEnumerable<(int DebtorId, decimal Amount)> parts)
    {
        SplitTemplate template = new();
        template.Update(name, consumptionDescription, myAmount, parts);
        return template;
    }

    public void Update(
        string name,
        string? consumptionDescription,
        decimal myAmount,
        IEnumerable<(int DebtorId, decimal Amount)> parts)
    {
        Name = name;
        ConsumptionDescription = consumptionDescription;
        MyAmount = myAmount;
        _parts.Clear();
        _parts.AddRange(parts.Select(p => new SplitTemplatePart(p.DebtorId, p.Amount)));
    }
}

/// <summary>Lo que pone un deudor en una plantilla de reparto.</summary>
public class SplitTemplatePart
{
    private SplitTemplatePart() { }

    internal SplitTemplatePart(int debtorId, decimal amount)
    {
        DebtorId = debtorId;
        Amount = amount;
    }

    public int Id { get; private set; }

    public int SplitTemplateId { get; private set; }

    public int DebtorId { get; private set; }

    public DebtorAggregate.Debtor? Debtor { get; private set; }

    public decimal Amount { get; private set; }
}
