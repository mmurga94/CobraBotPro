namespace CobraBotPro.Domain.Entities;

// Contadores globales del A/B test del onboarding mobile (Cerdito). Una fila por variante
// ("a" = con demo real, "b" = sin demo real). No tiene UserId: la asignación ocurre cuando el
// usuario aún es anónimo, así que no hay scoping por usuario ni query filter.
public class OnboardingExperimentStat
{
    public int Id { get; set; }

    public string Variant { get; set; } = string.Empty;

    public int Viewed { get; set; }

    public int Converted { get; set; }
}
