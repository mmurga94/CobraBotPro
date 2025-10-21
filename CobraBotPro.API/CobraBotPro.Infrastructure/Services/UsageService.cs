using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Infrastructure.Services;

public class UsageService(
    IUserUsageRepository userUsageRepository,
    ISubscriptionService subscriptionService,
    IUnitOfWork unitOfWork) : IUsageService
{
    private const int FREE_VOICE_MESSAGES_PER_MONTH = 15;
    private const int PREMIUM_VOICE_MESSAGES_PER_MONTH = 1000;

    public async Task<int> GetRemainingFreeVoiceMessagesAsync()
    {
        var hasPremium = await subscriptionService.HasActivePremiumAsync();
        var usage = await userUsageRepository.GetOrCreateByUserIdAsync();

        // Reset si es un nuevo mes
        if (usage.ShouldResetThisMonth())
        {
            usage.ResetForNewMonth();
            await unitOfWork.SaveChangesAsync();
        }

        // Determinar límite según tipo de usuario
        var messageLimit = hasPremium ? PREMIUM_VOICE_MESSAGES_PER_MONTH : FREE_VOICE_MESSAGES_PER_MONTH;
        var remaining = messageLimit - usage.MonthlyVoiceMessageCount;
        return remaining > 0 ? remaining : 0;
    }

    public async Task<bool> CanSendVoiceMessageAsync()
    {
        var remaining = await GetRemainingFreeVoiceMessagesAsync();
        return remaining > 0;
    }

    public async Task IncrementVoiceMessageUsageAsync()
    {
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
