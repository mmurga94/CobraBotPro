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

        var currentUserService = context.HttpContext.RequestServices
            .GetRequiredService<ICurrentUserService>();

        var userId = currentUserService.GetCurrentUserId();
        var hasPremium = await subscriptionService.HasActivePremiumAsync(userId);

        if (!hasPremium)
        {
            context.Result = new ObjectResult(new
            {
                error = "Premium subscription required",
                message = "Upgrade to Starter plan ($9/month) to access voice assistant",
                upgradeUrl = "/subscription/upgrade"
            })
            {
                StatusCode = 402 // Payment Required
            };
            return;
        }

        await next();
    }
}
