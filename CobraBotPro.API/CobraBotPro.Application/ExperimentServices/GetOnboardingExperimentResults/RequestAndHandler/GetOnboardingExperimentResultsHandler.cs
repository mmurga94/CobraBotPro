using CobraBotPro.Application.ExperimentServices.GetOnboardingExperimentResults.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExperimentServices.GetOnboardingExperimentResults.RequestAndHandler;

public class GetOnboardingExperimentResultsHandler(IOnboardingExperimentRepository repository)
    : IRequestHandler<GetOnboardingExperimentResultsRequest, OnboardingExperimentResultsResponse>
{
    public async Task<OnboardingExperimentResultsResponse> Handle(
        GetOnboardingExperimentResultsRequest request, CancellationToken cancellationToken)
    {
        var stats = await repository.GetAllAsync();

        return new OnboardingExperimentResultsResponse
        {
            Variants = stats.Select(s => new OnboardingVariantResult
            {
                Variant = s.Variant,
                Viewed = s.Viewed,
                Converted = s.Converted,
                ConversionRate = s.Viewed == 0 ? 0 : (double)s.Converted / s.Viewed,
            }).ToList(),
        };
    }
}
