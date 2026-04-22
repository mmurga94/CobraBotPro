using CobraBotPro.Application.Services;
using CobraBotPro.Application.SubscriptionServices.SyncRevenueCatSubscription.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SubscriptionServices.SyncRevenueCatSubscription.RequestAndHandler;

public class SyncRevenueCatSubscriptionHandler(
    ICurrentUserService currentUserService,
    IRevenueCatApiService revenueCatApi,
    IRevenueCatSubscriptionRepository repository)
    : IRequestHandler<SyncRevenueCatSubscriptionRequest, SyncRevenueCatSubscriptionResponse>
{
    public async Task<SyncRevenueCatSubscriptionResponse> Handle(
        SyncRevenueCatSubscriptionRequest request,
        CancellationToken cancellationToken)
    {
        var userId = currentUserService.GetCurrentUserId();
        var entitlementId = revenueCatApi.EntitlementIdentifier;

        var info = await revenueCatApi.GetSubscriberEntitlementAsync(userId, cancellationToken);

        var subscription = new RevenueCatSubscription
        {
            UserId = userId,
            RevenueCatAppUserId = info?.AppUserId ?? userId.ToString(),
            EntitlementIdentifier = entitlementId,
            ProductIdentifier = info?.ProductIdentifier,
            Store = info?.Store,
            IsActive = info?.IsActive ?? false,
            ExpiresAt = info?.ExpiresAt,
            OriginalPurchaseDate = info?.OriginalPurchaseDate
        };

        await repository.UpsertAsync(subscription, cancellationToken);

        return new SyncRevenueCatSubscriptionResponse
        {
            IsActive = subscription.IsActive,
            ExpiresAt = subscription.ExpiresAt,
            ProductIdentifier = subscription.ProductIdentifier,
            Store = subscription.Store
        };
    }
}
