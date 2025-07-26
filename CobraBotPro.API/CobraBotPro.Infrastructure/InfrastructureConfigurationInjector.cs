using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Infrastructure.AccountsReceivableManagement;
using CobraBotPro.Infrastructure.AgentManagement;
using CobraBotPro.Infrastructure.AgentManagement.Interfaces;
using CobraBotPro.Infrastructure.AgentManagement.Tools;
using CobraBotPro.Infrastructure.AudioManagement;
using CobraBotPro.Infrastructure.DebtorManagement;
using CobraBotPro.Infrastructure.PaymentManagement;
using CobraBotPro.Infrastructure.Services;
using CobraBotPro.Infrastructure.UnitOfWorkManagement;
using CobraBotPro.Infrastructure.UserManagement;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.SemanticKernel;
using OpenAI;
using OpenAI.Audio;
using OpenAI.Chat;


namespace CobraBotPro.Infrastructure;

public static class InfrastructureConfigurationInjector
{
    public static IServiceCollection ConfigureInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<CobraBotProDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("db")));

        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IDebtorRepository, DebtorRepository>();
        services.AddScoped<IAccountsReceivableRepository, AccountsReceivableRepository>();
        services.AddScoped<IPaymentRepository, PaymentRepository>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<IAgentService, AgentService>();
        services.AddSingleton<IChatHistoryService, ChatHistoryService>();
        services.AddSingleton<IChatHistoryOptimizer, ChatHistoryReducer>();
        services.AddScoped<DebtorTools>();
        services.AddScoped<AccountsReceivableTools>();
        services.AddScoped<PaymentTools>();
        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.AddScoped<IAudioService, AudioService>();
        services.AddScoped<IIntentionAnalyzer, IntentionAnalyzer>();
        services.AddScoped<IDataParser, LLMDataParser>();
        services.AddHttpClient<IAudioService, AudioService>();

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
            ?? throw new InvalidOperationException("OpenAI API Key is required");

            var kernelBuilder = Kernel.CreateBuilder();
            kernelBuilder.AddOpenAIChatCompletion(LLMModels.o4Mini, apiKey);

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
            ?? throw new InvalidOperationException("OpenAI API Key is required");
            OpenAIClient openAIClient = new OpenAIClient(apiKey);
            return openAIClient.GetAudioClient(LLMModels.whisper1);
        });
    }

    private static void ConfigureAnalysisClient(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton<OpenAIClient>(provider => 
        {
            var apiKey = configuration["OpenAI:ApiKey"]
            ?? throw new InvalidOperationException("OpenAI API Key is required");
            OpenAIClient openAIClient = new OpenAIClient(apiKey);
            return openAIClient;
        });
    }
}
