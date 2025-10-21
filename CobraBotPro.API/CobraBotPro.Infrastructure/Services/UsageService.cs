using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Infrastructure.Services;

public class UsageService(
    IUserUsageRepository userUsageRepository,
    ISubscriptionService subscriptionService,
    IUnitOfWork unitOfWork) : IUsageService
{
    private const int FREE_VOICE_MESSAGES_PER_MONTH = 15;

    public async Task<int> GetRemainingFreeVoiceMessagesAsync()
    {
        // Si tiene premium, no tiene límite
        var hasPremium = await subscriptionService.HasActivePremiumAsync();
        if (hasPremium)
        {
            return int.MaxValue;
        }

        var usage = await userUsageRepository.GetOrCreateByUserIdAsync();

        // Reset si es un nuevo mes
        if (usage.ShouldResetThisMonth())
        {
            usage.ResetForNewMonth();
            await unitOfWork.SaveChangesAsync();
        }

        var remaining = FREE_VOICE_MESSAGES_PER_MONTH - usage.MonthlyVoiceMessageCount;
        return remaining > 0 ? remaining : 0;
    }

    public async Task<bool> CanSendVoiceMessageAsync()
    {
        // Si tiene premium, siempre puede enviar
        var hasPremium = await subscriptionService.HasActivePremiumAsync();
        if (hasPremium)
        {
            return true;
        }

        var remaining = await GetRemainingFreeVoiceMessagesAsync();
        return remaining > 0;
    }

    public async Task IncrementVoiceMessageUsageAsync()
    {
        // Si tiene premium, no incrementar contador
        var hasPremium = await subscriptionService.HasActivePremiumAsync();
        if (hasPremium)
        {
            return;
        }

        var usage = await userUsageRepository.GetOrCreateByUserIdAsync();

        // Reset si es un nuevo mes
        if (usage.ShouldResetThisMonth())
        {
            usage.ResetForNewMonth();
        }

        usage.IncrementVoiceMessageCount();
        await unitOfWork.SaveChangesAsync();
    }
}
