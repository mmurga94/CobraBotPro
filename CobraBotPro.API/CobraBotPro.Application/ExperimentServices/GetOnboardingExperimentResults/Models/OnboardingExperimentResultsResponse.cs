namespace CobraBotPro.Application.ExperimentServices.GetOnboardingExperimentResults.Models;

public class OnboardingExperimentResultsResponse
{
    public required List<OnboardingVariantResult> Variants { get; init; }
}

public class OnboardingVariantResult
{
    public required string Variant { get; init; }
    public int Viewed { get; init; }
    public int Converted { get; init; }
    // Tasa de conversión converted/viewed (0 si nadie vio aún).
    public double ConversionRate { get; init; }
}
