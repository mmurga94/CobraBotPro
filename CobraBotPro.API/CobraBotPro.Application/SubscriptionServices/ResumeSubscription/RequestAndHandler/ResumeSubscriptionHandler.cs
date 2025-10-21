using CobraBotPro.Application.Services;
using CobraBotPro.Application.SubscriptionServices.ResumeSubscription.Models;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SubscriptionServices.ResumeSubscription.RequestAndHandler;

public class ResumeSubscriptionHandler(
    ISubscriptionRepository subscriptionRepository,
    ILemonSqueezyApiService lemonSqueezyApiService,
    IUnitOfWork unitOfWork) : IRequestHandler<ResumeSubscriptionRequest, ResumeSubscriptionResponse>
{
    public async Task<ResumeSubscriptionResponse> Handle(ResumeSubscriptionRequest request, CancellationToken cancellationToken)
    {
        var subscription = await subscriptionRepository.GetByUserIdAsync();

        if (subscription is null)
        {
            return new ResumeSubscriptionResponse
            {
                Success = false,
                Message = "No tienes una suscripción."
            };
        }

        if (!subscription.CanPerformAction())
        {
            var seconds = subscription.GetRemainingWaitSeconds();
            var minutes = seconds / 60;
            return new ResumeSubscriptionResponse
            {
                Success = false,
                Message = $"Debes esperar {minutes} minutos antes de realizar otra acción."
            };
        }

        if (subscription.Status != SubscriptionStatus.Cancelled)
        {
            return new ResumeSubscriptionResponse
            {
                Success = false,
                Message = "Solo puedes reactivar suscripciones canceladas."
            };
        }

        if (subscription.CurrentPeriodEnd.HasValue && subscription.CurrentPeriodEnd.Value <= DateTime.UtcNow)
        {
            return new ResumeSubscriptionResponse
            {
                Success = false,
                Message = "Tu suscripción ha expirado. Por favor crea una nueva suscripción."
            };
        }

        var resumed = await lemonSqueezyApiService.ResumeSubscriptionAsync(subscription.LemonSqueezySubscriptionId);

        if (!resumed)
        {
            return new ResumeSubscriptionResponse
            {
                Success = false,
                Message = "Error al reactivar la suscripción. Intenta nuevamente."
            };
        }

        subscription.UpdatedAt = DateTime.UtcNow;
        await unitOfWork.SaveChangesAsync();

        return new ResumeSubscriptionResponse
        {
            Success = true,
            Message = "Tu solicitud de reactivación está siendo procesada."
        };
    }
}
