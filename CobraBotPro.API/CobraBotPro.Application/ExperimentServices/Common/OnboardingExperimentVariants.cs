namespace CobraBotPro.Application.ExperimentServices.Common;

// Variantes válidas del A/B test del onboarding. Cualquier otro valor se ignora al registrar
// eventos, para no crear filas basura ni inflar contadores con entradas inválidas.
public static class OnboardingExperimentVariants
{
    public const string WithRealDemo = "a";
    public const string WithoutRealDemo = "b";

    public static bool IsValid(string variant) =>
        variant is WithRealDemo or WithoutRealDemo;
}
