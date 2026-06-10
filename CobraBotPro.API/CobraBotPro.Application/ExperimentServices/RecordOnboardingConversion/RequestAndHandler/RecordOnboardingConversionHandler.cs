using CobraBotPro.Application.ExperimentServices.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExperimentServices.RecordOnboardingConversion.RequestAndHandler;

public class RecordOnboardingConversionHandler(IOnboardingExperimentRepository repository)
    : IRequestHandler<RecordOnboardingConversionRequest>
{
    public async Task Handle(RecordOnboardingConversionRequest request, CancellationToken cancellationToken)
    {
        if (!OnboardingExperimentVariants.IsValid(request.Variant)) return;
        await repository.IncrementConvertedAsync(request.Variant);
    }
}
