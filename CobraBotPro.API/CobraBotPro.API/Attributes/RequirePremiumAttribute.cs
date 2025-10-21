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

        // Si tiene premium, permitir acceso
        if (hasPremium)
        {
            await next();
            return;
        }

        // Si no tiene premium, verificar mensajes gratuitos
        var canSend = await usageService.CanSendVoiceMessageAsync();
        var remaining = await usageService.GetRemainingFreeVoiceMessagesAsync();

        if (!canSend)
        {
            context.Result = new ObjectResult(new
            {
                error = "Free message limit reached",
                message = $"You've used all your {15} free voice messages this month. Upgrade to Starter plan ($9/month) for unlimited access.",
                remainingFreeMessages = 0,
                upgradeUrl = "/subscription/upgrade"
            })
            {
                StatusCode = 402 // Payment Required
            };
            return;
        }

        // Tiene mensajes gratis disponibles, permitir acceso
        await next();
    }
}
