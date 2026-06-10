using CobraBotPro.Application.ExperimentServices.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExperimentServices.RecordOnboardingView.RequestAndHandler;

public class RecordOnboardingViewHandler(IOnboardingExperimentRepository repository)
    : IRequestHandler<RecordOnboardingViewRequest>
{
    public async Task Handle(RecordOnboardingViewRequest request, CancellationToken cancellationToken)
    {
        if (!OnboardingExperimentVariants.IsValid(request.Variant)) return;
        await repository.IncrementViewedAsync(request.Variant);
    }
}
