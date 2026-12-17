using CobraBotPro.Application.BudgetServices.BudgetTransfers.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.BudgetServices.CreateBudget.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.GetBudgetAverages.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.GetBudgetStatus.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.UpdateBudget.RequestAndHandler;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Moq;
using static CobraBotPro.Application.Tests.BudgetServices.BudgetTestData;

namespace CobraBotPro.Application.Tests.BudgetServices;

public class BudgetEndpointsTests
{
    [Fact]
    public async Task Update_FromAnAppVersionThatOnlySendsTheAmount_ShouldKeepKindAndWeeklyCap()
    {
        var budget = ForCategory(1, FoodOut, 500m, BudgetKind.Variable, weekly: 125m);
        var handler = new UpdateBudgetHandler(Repository(budget).Object, Mock.Of<IExpenseCategoryRepository>(), Mock.Of<IUnitOfWork>());

        var result = await handler.Handle(new UpdateBudgetRequest { Id = 1, Amount = 600m }, default);

        result.IsSuccess.Should().BeTrue();
        budget.Amount.Should().Be(600m);
        budget.WeeklyAmount.Should().Be(125m);
    }

    [Fact]
    public async Task Update_WithKind_ShouldSetOrClearTheWeeklyCap()
    {
        var budget = ForCategory(1, FoodOut, 500m, BudgetKind.Variable, weekly: 125m);
        var handler = new UpdateBudgetHandler(Repository(budget).Object, Mock.Of<IExpenseCategoryRepository>(), Mock.Of<IUnitOfWork>());

        await handler.Handle(new UpdateBudgetRequest { Id = 1, Amount = 500m, Kind = BudgetKind.Variable, WeeklyAmount = null }, default);

        budget.WeeklyAmount.Should().BeNull();
    }

    [Fact]
    public async Task Update_CategoryToVariable_ShouldMakeItsFixedSuperCategoryVariable()
    {
        var personal = ForSuper(1, PersonalId, "Personales", 900m, BudgetKind.Fixed);
        var taxi = ForCategory(2, Taxi, 200m, BudgetKind.Fixed);
        var categories = new Mock<IExpenseCategoryRepository>();
        categories.Setup(r => r.GetByUserAsync()).ReturnsAsync(Categories);
        var handler = new UpdateBudgetHandler(Repository(personal, taxi).Object, categories.Object, Mock.Of<IUnitOfWork>());

        await handler.Handle(new UpdateBudgetRequest { Id = 2, Amount = 200m, Kind = BudgetKind.Variable }, default);

        taxi.Kind.Should().Be(BudgetKind.Variable);
        personal.Kind.Should().Be(BudgetKind.Variable);
    }

    [Fact]
    public async Task Create_FixedSuperCategory_WithAVariableCategoryInside_ShouldBeVariable()
    {
        Budget? created = null;
        var budgets = Repository(ForCategory(1, Taxi, 200m, BudgetKind.Variable));
        budgets.Setup(r => r.CreateAsync(It.IsAny<Budget>())).Callback<Budget>(b => created = b).ReturnsAsync((Budget b) => b);
        var categories = new Mock<IExpenseCategoryRepository>();
        categories.Setup(r => r.GetByUserAsync()).ReturnsAsync(Categories);
        var supers = new Mock<IExpenseSuperCategoryRepository>();
        supers.Setup(r => r.GetByIdAsync(PersonalId)).ReturnsAsync(ExpenseSuperCategory.Create("Personales", "#fff", "pricetag"));
        var handler = new CreateBudgetHandler(budgets.Object, categories.Object, supers.Object, Mock.Of<IUnitOfWork>());

        var result = await handler.Handle(new CreateBudgetRequest { SuperCategoryId = PersonalId, Amount = 900m, Kind = BudgetKind.Fixed }, default);

        result.IsSuccess.Should().BeTrue();
        created!.Kind.Should().Be(BudgetKind.Variable);
    }

    [Fact]
    public async Task Create_Pool_ShouldKeepItsCategoriesAndName()
    {
        Budget? created = null;
        var budgets = new Mock<IBudgetRepository>();
        budgets.Setup(r => r.GetByUserAsync()).ReturnsAsync([]);
        budgets.Setup(r => r.CreateAsync(It.IsAny<Budget>())).Callback<Budget>(b => created = b).ReturnsAsync((Budget b) => b);
        var categories = new Mock<IExpenseCategoryRepository>();
        categories.Setup(r => r.GetByUserAsync()).ReturnsAsync(Categories);
        var handler = new CreateBudgetHandler(budgets.Object, categories.Object, Mock.Of<IExpenseSuperCategoryRepository>(), Mock.Of<IUnitOfWork>());

        var result = await handler.Handle(new CreateBudgetRequest
        {
            CategoryIds = [FoodOut.Id, GoingOut.Id],
            Name = " Comida y salidas ",
            Amount = 500m,
            WeeklyAmount = 125m,
        }, default);

        result.IsSuccess.Should().BeTrue();
        created!.IsPool.Should().BeTrue();
        created.Name.Should().Be("Comida y salidas");
        created.Kind.Should().Be(BudgetKind.Variable);
        created.WeeklyAmount.Should().Be(125m);
        created.PoolCategories.Select(c => c.Id).Should().BeEquivalentTo([FoodOut.Id, GoingOut.Id]);
    }

    [Fact]
    public async Task Create_CategoryBudget_ForACategoryInAPool_ShouldFail()
    {
        var budgets = Repository(Pool(1, "Comida y salidas", 500m, null, FoodOut, GoingOut));
        var categories = new Mock<IExpenseCategoryRepository>();
        categories.Setup(r => r.GetByIdAsync(FoodOut.Id)).ReturnsAsync(FoodOut);
        var handler = new CreateBudgetHandler(budgets.Object, categories.Object, Mock.Of<IExpenseSuperCategoryRepository>(), Mock.Of<IUnitOfWork>());

        var result = await handler.Handle(new CreateBudgetRequest { CategoryId = FoodOut.Id, Amount = 100m }, default);

        result.IsFailure.Should().BeTrue();
        result.ErrorMessage.Should().Be("Esa categoría ya está en el fondo Comida y salidas.");
    }

    [Fact]
    public async Task Transfer_ShouldNotMoveMoreThanTheBudgetHasThatMonth()
    {
        var gifts = ForCategory(1, Gifts, 100m);
        var food = ForCategory(2, FoodOut, 500m);
        var transfers = new Mock<IBudgetTransferRepository>();
        transfers.Setup(r => r.GetByMonthAsync(It.IsAny<DateOnly>()))
            .ReturnsAsync([BudgetTransfer.Create(Today, 1, 2, 70m, DateTime.UtcNow)]);
        transfers.Setup(r => r.CreateAsync(It.IsAny<BudgetTransfer>())).ReturnsAsync((BudgetTransfer t) => t);
        var handler = new CreateBudgetTransferHandler(Repository(gifts, food).Object, transfers.Object, Mock.Of<IUserSettingsRepository>(), Mock.Of<IUnitOfWork>());

        var tooMuch = await handler.Handle(new CreateBudgetTransferRequest { FromBudgetId = 1, ToBudgetId = 2, Amount = 40m, Month = Today }, default);
        tooMuch.ErrorMessage.Should().Be("De Regalos puedes mover hasta S/30.00 ese mes.");

        var ok = await handler.Handle(new CreateBudgetTransferRequest { FromBudgetId = 1, ToBudgetId = 2, Amount = 30m, Month = Today }, default);
        ok.IsSuccess.Should().BeTrue();
        transfers.Verify(r => r.CreateAsync(It.Is<BudgetTransfer>(t => t.Amount == 30m && t.Month == new DateOnly(2026, 12, 1))));
    }

    [Fact]
    public void Status_ShouldSpreadWhatIsLeftOverTheDaysLeft()
    {
        var periods = new BudgetPeriods(Today);
        var food = ForCategory(1, FoodOut, 500m, weekly: 125m);
        var status = BudgetCalculator.Calculate(food, Categories, [Spent(1, 12, FoodOut, 25m)], [], periods);

        var response = GetBudgetStatusHandler.Build(new BudgetSnapshot(periods, "PEN", [status]));

        var item = response.Budgets.Single();
        item.Available.Should().Be(100m);
        item.AvailablePeriod.Should().Be(BudgetPeriod.Week);
        item.PerDay.Should().Be(20m, "quedan 5 días de la semana contando hoy");
        item.MonthRemaining.Should().Be(475m);
    }

    [Fact]
    public void Status_ShouldHaveTheMonthAndTheWeekViews()
    {
        var periods = new BudgetPeriods(new DateOnly(2026, 12, 30));
        var food = ForCategory(1, FoodOut, 900m);
        var taxi = ForCategory(2, Taxi, 300m, weekly: 100m);
        IReadOnlyList<BudgetExpense> expenses = [Spent(10, 12, FoodOut, 700m), Spent(29, 12, FoodOut, 40m), Spent(10, 12, Taxi, 250m), Spent(29, 12, Taxi, 20m)];

        var response = GetBudgetStatusHandler.Build(new BudgetSnapshot(periods, "PEN",
            [BudgetCalculator.Calculate(food, Categories, expenses, [], periods), BudgetCalculator.Calculate(taxi, Categories, expenses, [], periods)]));

        var foodItem = response.Budgets.Single(b => b.Id == 1);
        foodItem.ThisMonth.Available.Should().Be(160m);
        foodItem.ThisMonth.PerDay.Should().Be(80m, "quedan 2 días del mes contando hoy");
        foodItem.ThisWeek.Should().BeNull("sin tope semanal no va en la semana");

        var taxiWeek = response.Budgets.Single(b => b.Id == 2).ThisWeek!;
        taxiWeek.Amount.Should().Be(100m);
        taxiWeek.Spent.Should().Be(20m);
        taxiWeek.Available.Should().Be(30m, "a la semana le quedan 80 pero al mes solo 30");
        taxiWeek.LimitedByMonth.Should().BeTrue();
        taxiWeek.PerDay.Should().Be(6m, "quedan 5 días de la semana (hasta el domingo 3) contando hoy");
    }

    [Fact]
    public void Averages_ShouldSkipTheMonthsBeforeTheFirstExpense()
    {
        var from = new DateOnly(2026, 9, 1);
        var to = new DateOnly(2026, 11, 30);

        var averages = GetBudgetAveragesHandler.Calculate(
            [Spent(10, 10, FoodOut, 300m), Spent(5, 11, FoodOut, 100m), Spent(6, 11, Taxi, 50m), Spent(7, 11, Taxi, null)],
            Categories, from, to);

        averages.Months.Should().Be(2);
        averages.From.Should().Be(new DateOnly(2026, 10, 1));
        averages.Categories.Single(c => c.CategoryId == FoodOut.Id).Average.Should().Be(200m);
        averages.Categories.Single(c => c.CategoryId == Taxi.Id).Average.Should().Be(25m);
        averages.SuperCategories.Single(s => s.SuperCategoryId == PersonalId).Average.Should().Be(225m);
    }

    private static Mock<IBudgetRepository> Repository(params Budget[] budgets)
    {
        var repository = new Mock<IBudgetRepository>();
        repository.Setup(r => r.GetByUserAsync()).ReturnsAsync(budgets);
        foreach (var budget in budgets)
            repository.Setup(r => r.GetByIdAsync(budget.Id)).ReturnsAsync(budget);
        return repository;
    }
}
