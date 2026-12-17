using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.SavingsServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Infrastructure.ExpenseManagement;
using FluentAssertions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace CobraBotPro.Application.Tests.ExpenseServices;

public class ExpenseAnalystJobsTests
{
    private static readonly Guid UserId = Guid.NewGuid();
    private static readonly IReadOnlyList<AnalystMessage> Question = [new("user", "¿Cómo voy este mes?")];

    private sealed class FakeAnalyst : IExpenseAnalystService
    {
        public int Calls;
        public AnalystDepth? Depth;
        public Func<Task<string>> Answer = () => Task.FromResult("Vas bien.");

        public async Task<AnalystAnswer> AnswerAsync(
            string context, IReadOnlyList<AnalystMessage> messages, AnalystDepth depth, CancellationToken cancellationToken)
        {
            Interlocked.Increment(ref Calls);
            Depth = depth;
            return new AnalystAnswer(await Answer());
        }

        public Task<SpendCheck> CheckSpendAsync(string context, string data, string question, CancellationToken cancellationToken)
            => throw new NotSupportedException();
    }

    /// <param name="questionsThisMonth">Las que el usuario ya hizo en el mes.</param>
    private static ExpenseAnalystJobs CreateJobs(FakeAnalyst analyst, TimeSpan maxWait, int questionsThisMonth = 0)
    {
        var usage = new Mock<IUserUsageRepository>();
        usage.Setup(r => r.GetOrCreateByUserIdAsync()).ReturnsAsync(new UserUsage
        {
            MonthlyAnalystQuestionCount = questionsThisMonth,
            LastResetDate = DateTime.UtcNow,
        });

        var categories = new Mock<IExpenseCategoryRepository>();
        categories.Setup(r => r.GetByUserAsync()).ReturnsAsync(Array.Empty<ExpenseCategory>());
        var currentUser = new Mock<ICurrentUserService>();
        currentUser.Setup(c => c.BeginUserScope(It.IsAny<Guid>())).Returns(Mock.Of<IDisposable>());

        var services = new ServiceCollection();
        services.AddSingleton<IExpenseAnalystService>(analyst);
        services.AddSingleton(currentUser.Object);
        services.AddSingleton(categories.Object);
        services.AddSingleton(Mock.Of<IExpenseRepository>());
        services.AddSingleton(Mock.Of<IBudgetRepository>());
        services.AddSingleton(Mock.Of<IBudgetTransferRepository>());
        services.AddScoped<BudgetData>();
        services.AddSingleton(Mock.Of<IIncomeRepository>());
        services.AddSingleton(Mock.Of<IPaymentMethodRepository>());
        services.AddSingleton(Mock.Of<ISavingsGoalRepository>());
        services.AddScoped<SavingsBalanceService>();
        services.AddSingleton(Mock.Of<IUserSettingsRepository>());
        services.AddScoped<ExpenseAnalystData>();
        services.AddSingleton(usage.Object);
        services.AddSingleton(Mock.Of<IUnitOfWork>());
        services.AddScoped<AnalystQuota>();

        return new ExpenseAnalystJobs(
            services.BuildServiceProvider().GetRequiredService<IServiceScopeFactory>(),
            new MemoryCache(new MemoryCacheOptions()),
            NullLogger<ExpenseAnalystJobs>.Instance)
        {
            MaxWait = maxWait,
        };
    }

    [Fact]
    public async Task ShouldReturnTheAnswerWhenItFinishesInTime()
    {
        var jobs = CreateJobs(new FakeAnalyst(), TimeSpan.FromSeconds(5));

        var result = await jobs.GetOrStartAsync(UserId, "q1", Question, CancellationToken.None);

        result.Should().Be(new AnalystJobResult(AnalystJobStatus.Done, "Vas bien.", Remaining: 99));
    }

    [Fact]
    public async Task ShouldKeepAnalyzingWhenThePhoneDisconnects()
    {
        var answer = new TaskCompletionSource<string>();
        var analyst = new FakeAnalyst { Answer = () => answer.Task };
        var jobs = CreateJobs(analyst, TimeSpan.FromSeconds(5));

        // El usuario sale de la app: Android corta la conexión y el request se cancela.
        using var disconnected = new CancellationTokenSource();
        disconnected.Cancel();
        var whileAway = await jobs.GetOrStartAsync(UserId, "q1", Question, disconnected.Token);
        whileAway.Status.Should().Be(AnalystJobStatus.Pending);

        // El análisis termina igual, y al volver la app pregunta con el mismo id.
        answer.SetResult("Comes fuera 1 de cada 2 días.");
        var onReturn = await jobs.GetOrStartAsync(UserId, "q1", Question, CancellationToken.None);

        onReturn.Should().Be(new AnalystJobResult(AnalystJobStatus.Done, "Comes fuera 1 de cada 2 días.", Remaining: 99));
        analyst.Calls.Should().Be(1, "la misma pregunta no se vuelve a analizar ni a contar");
    }

    [Fact]
    public async Task ShouldAnswerPendingWhileItIsStillThinking()
    {
        var answer = new TaskCompletionSource<string>();
        var jobs = CreateJobs(new FakeAnalyst { Answer = () => answer.Task }, TimeSpan.FromMilliseconds(50));

        var result = await jobs.GetOrStartAsync(UserId, "q1", Question, CancellationToken.None);

        result.Status.Should().Be(AnalystJobStatus.Pending);
        answer.SetResult("listo");
    }

    [Fact]
    public async Task ShouldRunAgainAfterAFailure()
    {
        var analyst = new FakeAnalyst { Answer = () => Task.FromException<string>(new HttpRequestException("OpenAI caído")) };
        var jobs = CreateJobs(analyst, TimeSpan.FromSeconds(5));

        var failed = await jobs.GetOrStartAsync(UserId, "q1", Question, CancellationToken.None);
        failed.Status.Should().Be(AnalystJobStatus.Failed);

        analyst.Answer = () => Task.FromResult("Ahora sí.");
        var retried = await jobs.GetOrStartAsync(UserId, "q1", Question, CancellationToken.None);

        retried.Status.Should().Be(AnalystJobStatus.Done);
        retried.Answer.Should().Be("Ahora sí.");
        analyst.Calls.Should().Be(2);
    }

    [Fact]
    public async Task ShouldUseTheLightModelAfterTheDeepQuestionsOfTheMonth()
    {
        var analyst = new FakeAnalyst();
        var jobs = CreateJobs(analyst, TimeSpan.FromSeconds(5), questionsThisMonth: AnalystQuota.DeepQuestionsPerMonth);

        await jobs.GetOrStartAsync(UserId, "q1", Question, CancellationToken.None);

        analyst.Depth.Should().Be(AnalystDepth.Light);
    }

    [Fact]
    public async Task ShouldAnswerWithTheLimitWithoutAskingTheModel()
    {
        var analyst = new FakeAnalyst();
        var jobs = CreateJobs(analyst, TimeSpan.FromSeconds(5), questionsThisMonth: AnalystQuota.MonthlyQuestions);

        var result = await jobs.GetOrStartAsync(UserId, "q1", Question, CancellationToken.None);

        // "done" y no un estado nuevo: las versiones de la app que no lo conocen seguirían preguntando para siempre.
        result.Status.Should().Be(AnalystJobStatus.Done);
        result.Answer.Should().StartWith($"Ya hiciste las {AnalystQuota.MonthlyQuestions} preguntas de este mes.");
        result.Remaining.Should().Be(0);
        analyst.Calls.Should().Be(0);
    }
}
