using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Moq;

namespace CobraBotPro.Application.Tests.ExpenseServices;

public class AnalystQuotaTests
{
    private readonly UserUsage usage = new() { LastResetDate = DateTime.UtcNow };
    private readonly AnalystQuota quota;

    public AnalystQuotaTests()
    {
        var repository = new Mock<IUserUsageRepository>();
        repository.Setup(r => r.GetOrCreateByUserIdAsync()).ReturnsAsync(usage);
        quota = new AnalystQuota(repository.Object, Mock.Of<IUnitOfWork>());
    }

    [Fact]
    public async Task FirstQuestionsOfTheMonth_UseTheDeepModel_TheRestTheLightOne()
    {
        var depths = new List<AnalystDepth>();
        for (var i = 0; i < AnalystQuota.DeepQuestionsPerMonth + 2; i++)
            depths.Add((await quota.TakeAsync())!.Depth);

        depths.Take(AnalystQuota.DeepQuestionsPerMonth).Should().AllBeEquivalentTo(AnalystDepth.Deep);
        depths.Skip(AnalystQuota.DeepQuestionsPerMonth).Should().AllBeEquivalentTo(AnalystDepth.Light);
        usage.MonthlyAnalystQuestionCount.Should().Be(AnalystQuota.DeepQuestionsPerMonth + 2);
    }

    [Fact]
    public async Task Remaining_CountsDownToTheMonthlyMax()
    {
        usage.MonthlyAnalystQuestionCount = AnalystQuota.MonthlyQuestions - 2;

        (await quota.TakeAsync())!.Remaining.Should().Be(1);
        (await quota.TakeAsync())!.Remaining.Should().Be(0);
        (await quota.TakeAsync()).Should().BeNull();

        usage.MonthlyAnalystQuestionCount.Should().Be(AnalystQuota.MonthlyQuestions, "la que no se hizo no cuenta");
    }

    [Fact]
    public async Task NewMonth_StartsOverWithTheDeepModel()
    {
        usage.MonthlyAnalystQuestionCount = AnalystQuota.MonthlyQuestions;
        usage.LastResetDate = DateTime.UtcNow.AddMonths(-1);

        var question = await quota.TakeAsync();

        question.Should().Be(new AnalystQuestion(AnalystDepth.Deep, AnalystQuota.MonthlyQuestions - 1));
    }

    [Theory]
    [InlineData("2026-10-10", "1 de noviembre")]
    [InlineData("2026-12-31", "1 de enero")]
    public void LimitReachedMessage_SaysWhenItRenews(string today, string renewsOn)
        => AnalystQuota.LimitReachedMessage(DateTime.Parse(today)).Should().EndWith($"desde el {renewsOn}.");
}
