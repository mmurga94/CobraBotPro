using MediatR;

namespace CobraBotPro.Application.ExperimentServices.RecordOnboardingConversion.RequestAndHandler;

public class RecordOnboardingConversionRequest : IRequest
{
    public required string Variant { get; init; }
}
