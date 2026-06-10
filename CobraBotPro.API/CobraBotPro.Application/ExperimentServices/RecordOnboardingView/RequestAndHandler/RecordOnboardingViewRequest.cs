using MediatR;

namespace CobraBotPro.Application.ExperimentServices.RecordOnboardingView.RequestAndHandler;

public class RecordOnboardingViewRequest : IRequest
{
    public required string Variant { get; init; }
}
