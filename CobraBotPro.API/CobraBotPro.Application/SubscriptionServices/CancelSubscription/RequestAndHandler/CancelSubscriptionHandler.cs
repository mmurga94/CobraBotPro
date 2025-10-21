using CobraBotPro.Application.Services;
using CobraBotPro.Application.SubscriptionServices.CancelSubscription.Models;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SubscriptionServices.CancelSubscription.RequestAndHandler;

public class CancelSubscriptionHandler(
    ISubscriptionRepository subscriptionRepository,
    ILemonSqueezyApiService lemonSqueezyApiService,
    IUnitOfWork unitOfWork) : IRequestHandler<CancelSubscriptionRequest, CancelSubscriptionResponse>
{
    public async Task<CancelSubscriptionResponse> Handle(CancelSubscriptionRequest request, CancellationToken cancellationToken)
    {
        var subscription = await subscriptionRepository.GetByUserIdAsync();

        if (subscription is null)
        {
            return new CancelSubscriptionResponse
            {
                Success = false,
                Message = "No tienes una suscripción activa."
            };
        }

        if (!subscription.CanPerformAction())
        {
            var seconds = subscription.GetRemainingWaitSeconds();
            var minutes = seconds / 60;
            return new CancelSubscriptionResponse
            {
                Success = false,
                Message = $"Debes esperar {minutes} minutos antes de realizar otra acción."
            };
        }

        var cancelled = await lemonSqueezyApiService.CancelSubscriptionAsync(subscription.LemonSqueezySubscriptionId);

        if (!cancelled)
        {
            return new CancelSubscriptionResponse
            {
                Success = false,
                Message = "Error al cancelar la suscripción. Intenta nuevamente."
            };
        }

        subscription.UpdatedAt = DateTime.UtcNow;
        await unitOfWork.SaveChangesAsync();

        return new CancelSubscriptionResponse
        {
            Success = true,
            Message = "Tu solicitud de cancelación está siendo procesada."
        };
    }
}
