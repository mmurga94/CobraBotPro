using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.OutlookServices.Common;
using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.SavingsServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Infrastructure.AccountsReceivableManagement;
using CobraBotPro.Infrastructure.AgentManagement;
using CobraBotPro.Infrastructure.AgentManagement.Interfaces;
using CobraBotPro.Infrastructure.AgentManagement.Tools;
using CobraBotPro.Infrastructure.AudioManagement;
using CobraBotPro.Infrastructure.DebtorManagement;
using CobraBotPro.Infrastructure.EmailForwardingManagement;
using CobraBotPro.Infrastructure.EmailSendingManagement;
using CobraBotPro.Infrastructure.ExperimentManagement;
using CobraBotPro.Infrastructure.IncomeManagement;
using CobraBotPro.Infrastructure.PaymentManagement;
using CobraBotPro.Infrastructure.SavingsGoalManagement;
using CobraBotPro.Infrastructure.Services;
using CobraBotPro.Infrastructure.SubscriptionManagement;
using CobraBotPro.Infrastructure.UnitOfWorkManagement;
using CobraBotPro.Infrastructure.ExpenseManagement;
using CobraBotPro.Infrastructure.GmailManagement;
using CobraBotPro.Infrastructure.GmailManagement.Parsing;
using CobraBotPro.Infrastructure.NotificationManagement;
using CobraBotPro.Infrastructure.OutlookManagement;
using CobraBotPro.Infrastructure.PendingExpenseManagement;
using CobraBotPro.Infrastructure.UserUsageManagement;
using CobraBotPro.Infrastructure.UserSettingsManagement;
using CobraBotPro.Infrastructure.PendingAlarmManagement;
using Microsoft.AspNetCore.DataProtection;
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
        services.AddScoped<IExpenseTemplateRepository, ExpenseTemplateRepository>();
        services.AddScoped<ISplitTemplateRepository, SplitTemplateRepository>();
        services.AddScoped<IPaymentMethodRepository, PaymentMethodRepository>();
        services.AddScoped<IIncomeRepository, IncomeRepository>();
        services.AddScoped<ISavingsGoalRepository, SavingsGoalRepository>();
        services.AddScoped<IExpenseSuperCategoryRepository, ExpenseSuperCategoryRepository>();
        services.AddScoped<IOnboardingExperimentRepository, OnboardingExperimentRepository>();
        services.AddScoped<IBudgetRepository, BudgetRepository>();
        services.AddScoped<IBudgetTransferRepository, BudgetTransferRepository>();
        services.AddScoped<IBudgetAlertRepository, BudgetAlertRepository>();
        services.AddScoped<IPendingExpenseRepository, PendingExpenseRepository>();
        services.AddScoped<IEmailForwardingAddressRepository, EmailForwardingAddressRepository>();
        services.AddScoped<IOutlookConnectionRepository, OutlookConnectionRepository>();
        services.AddScoped<IDeviceTokenRepository, DeviceTokenRepository>();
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
        services.AddScoped<IExpenseAnalystService, ExpenseAnalystService>();
        services.AddSingleton<IExpenseAnalystJobs, ExpenseAnalystJobs>();
        services.AddScoped<ExpenseAnalystData>();
        services.AddScoped<AnalystQuota>();
        services.AddScoped<SavingsBalanceService>();
        services.AddScoped<BudgetData>();
        services.AddScoped<BudgetAlertService>();
        services.AddScoped<ExpenseAnalystTools>();
        services.AddScoped<AnalystBudgetActions>();
        services.AddScoped<ICategoryAiAssignmentService, CategoryAiAssignmentService>();
        services.AddScoped<ITokenProtector, TokenProtector>();
        services.AddScoped<IOAuthStateService, OAuthStateService>();
        services.AddScoped<IPendingAlarmTokenService, PendingAlarmTokenService>();
        services.AddScoped<IPendingExpenseTokenService, PendingExpenseTokenService>();
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<BankEmailIngestor>();
        services.AddScoped<IEmailForwardingDomain, EmailForwardingDomain>();
        services.AddScoped<InboundEmailWebhookService>();
        services.AddScoped<OutlookAccess>();
        services.AddScoped<OutlookBankEmails>();
        services.AddScoped<OutlookWebhookService>();
        services.AddSingleton<OutlookNotificationQueue>();
        services.ConfigureBankEmailParsing();
        services.AddMemoryCache();
        // Las keys cifran los refresh tokens de Microsoft: si no se persisten, cada redeploy invalida
        // las conexiones de Outlook ya guardadas.
        services.ConfigureDataProtection(configuration);
        services.AddHostedService<OutlookNotificationWorker>();
        services.AddHostedService<OutlookSubscriptionRenewalService>();
        services.AddSingleton<ExpoPushReceiptQueue>();
        services.AddHostedService<ExpoPushReceiptWorker>();
        services.AddHostedService<PendingAlarmWorker>();
        services.AddHttpClient<ISpeechToTextService, SpeechToTextService>();
        services.AddHttpClient<ILemonSqueezyApiService, LemonSqueezyApiService>();
        services.AddHttpClient<IRevenueCatApiService, RevenueCatApiService>();
        services.AddHttpClient<ISupabaseAdminService, SupabaseAdminService>();
        services.AddHttpClient<IExchangeRateService, ExchangeRateService>();
        services.AddHttpClient<IMicrosoftOAuthService, MicrosoftOAuthService>();
        services.AddHttpClient<IOutlookMailService, OutlookMailService>();
        services.AddHttpClient<IPushNotificationService, ExpoPushNotificationService>();
        services.AddHttpClient<IEmailSender, ResendEmailSender>();

        services.ConfigureKernelPlugins(configuration);
        services.ConfigureAudioClient(configuration);
        services.ConfigureAnalysisClient(configuration);

        return services;
    }

    private static void ConfigureDataProtection(this IServiceCollection services, IConfiguration configuration)
    {
        var builder = services.AddDataProtection().SetApplicationName("CobraBotPro");

        var keysPath = configuration["DataProtection:KeysPath"];
        if (!string.IsNullOrWhiteSpace(keysPath))
        {
            builder.PersistKeysToFileSystem(new DirectoryInfo(keysPath));
        }
    }

    private static void ConfigureBankEmailParsing(this IServiceCollection services)
    {
        services.AddScoped<IBankEmailTemplate, BcpTemplate>();
        services.AddScoped<IBankEmailTemplate, InterbankTemplate>();
        services.AddScoped<IBankEmailTemplate, BbvaTemplate>();
        services.AddScoped<IBankEmailTemplate, YapeTemplate>();
        services.AddScoped<IBankEmailTemplate, DinersClubTemplate>();
        services.AddScoped<IBankEmailTemplate, FalabellaTemplate>();
        services.AddScoped<IBankEmailTemplate, SipTemplate>();
        services.AddScoped<LlmBankEmailParser>();
        services.AddScoped<IBankEmailParserService, BankEmailParserService>();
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
