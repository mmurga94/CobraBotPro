using CobraBotPro.Application.Services;
using CobraBotPro.Application.SubscriptionServices.GetSubscriptionStatus.Models;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SubscriptionServices.GetSubscriptionStatus.RequestAndHandler;

public class GetSubscriptionStatusHandler(
    ISubscriptionRepository repository,
    ICurrentUserService currentUserService)
    : IRequestHandler<GetSubscriptionStatusRequest, GetSubscriptionStatusResponse>
{
    public async Task<GetSubscriptionStatusResponse> Handle(
        GetSubscriptionStatusRequest request,
        CancellationToken cancellationToken)
    {
        var userId = currentUserService.GetCurrentUserId();
        var subscription = await repository.GetByUserIdAsync(userId);

        if (subscription == null)
        {
            return new GetSubscriptionStatusResponse
            {
                IsActive = false,
                Status = SubscriptionStatus.Expired
            };
        }

        return new GetSubscriptionStatusResponse
        {
            IsActive = subscription.IsActive(),
            CurrentPeriodEnd = subscription.CurrentPeriodEnd,
            Status = subscription.Status
        };
    }
}
