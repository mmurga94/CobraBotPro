using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Infrastructure.AccountsReceivableManagement;
using CobraBotPro.Infrastructure.AgentManagement;
using CobraBotPro.Infrastructure.AgentManagement.Interfaces;
using CobraBotPro.Infrastructure.AgentManagement.Tools;
using CobraBotPro.Infrastructure.AudioManagement;
using CobraBotPro.Infrastructure.DebtorManagement;
using CobraBotPro.Infrastructure.ExperimentManagement;
using CobraBotPro.Infrastructure.PaymentManagement;
using CobraBotPro.Infrastructure.Services;
using CobraBotPro.Infrastructure.SubscriptionManagement;
using CobraBotPro.Infrastructure.UnitOfWorkManagement;
using CobraBotPro.Infrastructure.ExpenseManagement;
using CobraBotPro.Infrastructure.UserUsageManagement;
using CobraBotPro.Infrastructure.UserSettingsManagement;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.SemanticKernel;
using OpenAI;
using OpenAI.Audio;


namespace CobraBotPro.Infrastructure;

public static class InfrastructureConfigurationInjector
{
    public static IServiceCollection ConfigureInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<CobraBotProDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("db")));

        services.AddScoped<IDebtorRepository, DebtorRepository>();
        services.AddScoped<IAccountsReceivableRepository, AccountsReceivableRepository>();
        services.AddScoped<IPaymentRepository, PaymentRepository>();
        services.AddScoped<ISubscriptionRepository, SubscriptionRepository>();
        services.AddScoped<IRevenueCatSubscriptionRepository, RevenueCatSubscriptionRepository>();
        services.AddScoped<IUserUsageRepository, UserUsageRepository>();
        services.AddScoped<IUserSettingsRepository, UserSettingsRepository>();
        services.AddScoped<IExpenseRepository, ExpenseRepository>();
        services.AddScoped<IExpenseCategoryRepository, ExpenseCategoryRepository>();
        services.AddScoped<IExpenseTagRepository, ExpenseTagRepository>();
        services.AddScoped<IExpenseSuperCategoryRepository, ExpenseSuperCategoryRepository>();
        services.AddScoped<IOnboardingExperimentRepository, OnboardingExperimentRepository>();
        services.AddScoped<IBudgetRepository, BudgetRepository>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<IAgentService, AgentService>();
        services.AddScoped<ISubscriptionService, SubscriptionService>();
        services.AddScoped<IUsageService, UsageService>();
        services.AddScoped<LemonSqueezyWebhookService>();
        services.AddScoped<RevenueCatWebhookService>();
        services.AddScoped<WebhookSignatureValidator>();
        services.AddSingleton<IChatHistoryService, ChatHistoryService>();
        services.AddScoped<DebtorTools>();
        services.AddScoped<AccountsReceivableTools>();
        services.AddScoped<PaymentTools>();
        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.AddScoped<IUserDataEraser, UserDataEraser>();
        services.AddScoped<ISpeechToTextService, SpeechToTextService>();
        services.AddScoped<IInterpreterService, InterpreterService>();
        services.AddScoped<IAudioValidationService, AudioValidationService>();
        services.AddScoped<IExpenseImageExtractorService, ExpenseImageExtractorService>();
        services.AddScoped<ICategoryAiAssignmentService, CategoryAiAssignmentService>();
        services.AddMemoryCache();
        services.AddHttpClient<ISpeechToTextService, SpeechToTextService>();
        services.AddHttpClient<ILemonSqueezyApiService, LemonSqueezyApiService>();
        services.AddHttpClient<IRevenueCatApiService, RevenueCatApiService>();
        services.AddHttpClient<ISupabaseAdminService, SupabaseAdminService>();
        services.AddHttpClient<IExchangeRateService, ExchangeRateService>();

        services.ConfigureKernelPlugins(configuration);
        services.ConfigureAudioClient(configuration);
        services.ConfigureAnalysisClient(configuration);

        return services;
    }

    private static void ConfigureKernelPlugins(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddTransient<Kernel>(sp =>
        {
            var apiKey = configuration["OpenAI:ApiKey"]
            ?? throw new InvalidOperationException("Se requiere la clave API de OpenAI");

            var kernelBuilder = Kernel.CreateBuilder();
            kernelBuilder.AddOpenAIChatCompletion(LLMModels.Gpt4_1Nano, apiKey);

            var debtorPlugin = KernelPluginFactory.CreateFromType<DebtorTools>(
                             serviceProvider: sp);
            var accountsReceivablePlugin = KernelPluginFactory.CreateFromType<AccountsReceivableTools>(
                             serviceProvider: sp);
            var paymentPlugin = KernelPluginFactory.CreateFromType<PaymentTools>(
                             serviceProvider: sp);

            kernelBuilder.Plugins.Add(debtorPlugin);
            kernelBuilder.Plugins.Add(accountsReceivablePlugin);
            kernelBuilder.Plugins.Add(paymentPlugin);
            return kernelBuilder.Build();
        });
    }

    private static void ConfigureAudioClient(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton<AudioClient>(provider => 
        {
            var apiKey = configuration["OpenAI:ApiKey"]
            ?? throw new InvalidOperationException("Se requiere la clave API de OpenAI");
            OpenAIClient openAIClient = new OpenAIClient(apiKey);
            return openAIClient.GetAudioClient(LLMModels.whisper1);
        });
    }

    private static void ConfigureAnalysisClient(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton<OpenAIClient>(provider => 
        {
            var apiKey = configuration["OpenAI:ApiKey"]
            ?? throw new InvalidOperationException("Se requiere la clave API de OpenAI");
            OpenAIClient openAIClient = new OpenAIClient(apiKey);
            return openAIClient;
        });
    }
}
