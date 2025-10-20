using CobraBotPro.Application.Services;
using CobraBotPro.Application.SubscriptionServices.ResumeSubscription.Models;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SubscriptionServices.ResumeSubscription.RequestAndHandler;

public class ResumeSubscriptionHandler(
    ISubscriptionRepository subscriptionRepository,
    ILemonSqueezyApiService lemonSqueezyApiService) : IRequestHandler<ResumeSubscriptionRequest, ResumeSubscriptionResponse>
{
    public async Task<ResumeSubscriptionResponse> Handle(ResumeSubscriptionRequest request, CancellationToken cancellationToken)
    {
        var subscription = await subscriptionRepository.GetByUserIdAsync();

        if (subscription is null)
        {
            return new ResumeSubscriptionResponse
            {
                Success = false,
                Message = "No subscription found for this user"
            };
        }

        // Only allow resuming cancelled subscriptions
        if (subscription.Status != SubscriptionStatus.Cancelled)
        {
            return new ResumeSubscriptionResponse
            {
                Success = false,
                Message = $"Cannot resume subscription with status: {subscription.Status}. Only cancelled subscriptions can be resumed."
            };
        }

        // Check if subscription is still in grace period
        if (subscription.CurrentPeriodEnd.HasValue && subscription.CurrentPeriodEnd.Value <= DateTime.UtcNow)
        {
            return new ResumeSubscriptionResponse
            {
                Success = false,
                Message = "Subscription has already expired. Please create a new subscription."
            };
        }

        var resumed = await lemonSqueezyApiService.ResumeSubscriptionAsync(subscription.LemonSqueezySubscriptionId);

        if (resumed)
        {
            return new ResumeSubscriptionResponse
            {
                Success = true,
                Message = "Subscription reactivated successfully. Your subscription will continue as normal."
            };
        }

        return new ResumeSubscriptionResponse
        {
            Success = false,
            Message = "Failed to reactivate subscription. Please try again or contact support."
        };
    }
}
