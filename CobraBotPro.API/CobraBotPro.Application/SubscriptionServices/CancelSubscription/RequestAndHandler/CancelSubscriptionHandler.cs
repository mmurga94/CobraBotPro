using CobraBotPro.Application.Services;
using CobraBotPro.Application.SubscriptionServices.CancelSubscription.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SubscriptionServices.CancelSubscription.RequestAndHandler;

public class CancelSubscriptionHandler(
    ISubscriptionRepository subscriptionRepository,
    ILemonSqueezyApiService lemonSqueezyApiService) : IRequestHandler<CancelSubscriptionRequest, CancelSubscriptionResponse>
{
    public async Task<CancelSubscriptionResponse> Handle(CancelSubscriptionRequest request, CancellationToken cancellationToken)
    {
        var subscription = await subscriptionRepository.GetByUserIdAsync();

        if (subscription is null)
        {
            return new CancelSubscriptionResponse
            {
                Success = false,
                Message = "No subscription found for this user"
            };
        }

        var cancelled = await lemonSqueezyApiService.CancelSubscriptionAsync(subscription.LemonSqueezySubscriptionId);

        if (cancelled)
        {
            return new CancelSubscriptionResponse
            {
                Success = true,
                Message = "Subscription cancellation requested successfully. Your subscription will remain active until the end of the current billing period."
            };
        }

        return new CancelSubscriptionResponse
        {
            Success = false,
            Message = "Failed to cancel subscription. Please try again or contact support."
        };
    }
}
