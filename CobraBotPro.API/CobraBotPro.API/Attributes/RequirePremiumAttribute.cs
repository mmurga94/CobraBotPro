using CobraBotPro.Application.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace CobraBotPro.API.Attributes;

public class RequirePremiumAttribute : ActionFilterAttribute
{
    public override async Task OnActionExecutionAsync(
        ActionExecutingContext context,
        ActionExecutionDelegate next)
    {
        var subscriptionService = context.HttpContext.RequestServices
            .GetRequiredService<ISubscriptionService>();

        var usageService = context.HttpContext.RequestServices
            .GetRequiredService<IUsageService>();

        var hasPremium = await subscriptionService.HasActivePremiumAsync();
        var canSend = await usageService.CanSendVoiceMessageAsync();
        var remaining = await usageService.GetRemainingFreeVoiceMessagesAsync();

        if (!canSend)
        {
            // Mensaje diferente según tipo de usuario
            var errorMessage = hasPremium
                ? $"Límite de mensajes premium alcanzado: Has alcanzado tu límite mensual de 1000 mensajes de voz. El límite se reseteará el próximo mes."
                : $"Has usado todos tus 15 mensajes de voz gratis este mes. Mejora a Premium ($9/mes) para obtener 1000 mensajes por mes.";

            context.Result = new ObjectResult(new
            {
                error = errorMessage,
                message = errorMessage,
                remainingFreeMessages = 0,
                upgradeUrl = hasPremium ? null : "/subscription/upgrade"
            })
            {
                StatusCode = 402 // Payment Required
            };
            return;
        }

        // Tiene mensajes disponibles, permitir acceso
        await next();
    }
}
