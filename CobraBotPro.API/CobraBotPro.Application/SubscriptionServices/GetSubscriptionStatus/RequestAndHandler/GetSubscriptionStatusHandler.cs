using CobraBotPro.Application.Services;
using CobraBotPro.Application.SubscriptionServices.GetSubscriptionStatus.Models;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SubscriptionServices.GetSubscriptionStatus.RequestAndHandler;

public class GetSubscriptionStatusHandler(
    ISubscriptionRepository repository,
    IUsageService usageService)
    : IRequestHandler<GetSubscriptionStatusRequest, GetSubscriptionStatusResponse>
{
    public async Task<GetSubscriptionStatusResponse> Handle(
        GetSubscriptionStatusRequest request,
        CancellationToken cancellationToken)
    {
        var subscription = await repository.GetByUserIdAsync();
        var remainingFreeMessages = await usageService.GetRemainingFreeVoiceMessagesAsync();

        if (subscription == null)
        {
            return new GetSubscriptionStatusResponse
            {
                IsActive = false,
                Status = SubscriptionStatus.None,
                CanPerformAction = true,
                RemainingWaitSeconds = 0,
                RemainingFreeMessages = remainingFreeMessages
            };
        }

        return new GetSubscriptionStatusResponse
        {
            IsActive = subscription.IsActive(),
            CurrentPeriodEnd = subscription.CurrentPeriodEnd,
            Status = subscription.Status,
            CanPerformAction = subscription.CanPerformAction(),
            RemainingWaitSeconds = subscription.GetRemainingWaitSeconds(),
            RemainingFreeMessages = remainingFreeMessages
        };
    }
}
