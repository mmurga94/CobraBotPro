using CobraBotPro.Application.BudgetServices.CreateBudget.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using static CobraBotPro.Application.Tests.BudgetServices.BudgetTestData;

namespace CobraBotPro.Application.Tests.ExpenseServices;

/// <summary>
/// Lo que cambia el analista cuando el usuario le dice "aplícalo": pasa por los handlers de verdad (con sus
/// validaciones) contra repositorios en memoria.
/// </summary>
public class AnalystBudgetActionsTests
{
    private sealed class InMemoryBudgets(List<ExpenseCategory> categories, List<ExpenseSuperCategory> supers) : IBudgetRepository
    {
        public readonly List<Budget> Budgets = [];
        private int nextId = 100;

        public Task<Budget> CreateAsync(Budget budget)
        {
            SetId(budget, nextId++);
            budget.Category = categories.FirstOrDefault(c => c.Id == budget.CategoryId);
            budget.SuperCategory = supers.FirstOrDefault(s => s.Id == budget.SuperCategoryId);
            Budgets.Add(budget);
            return Task.FromResult(budget);
        }

        public Task<IEnumerable<Budget>> GetByUserAsync() => Task.FromResult<IEnumerable<Budget>>(Budgets.ToList());
        public Task<Budget?> GetByIdAsync(int id) => Task.FromResult(Budgets.FirstOrDefault(b => b.Id == id));
        public Task<bool> ExistsForCategoryAsync(int categoryId) => Task.FromResult(Budgets.Any(b => b.CategoryId == categoryId));
        public Task<bool> ExistsForSuperCategoryAsync(int superCategoryId) => Task.FromResult(Budgets.Any(b => b.SuperCategoryId == superCategoryId));

        public Task DeleteAsync(int id)
        {
            Budgets.RemoveAll(b => b.Id == id);
            return Task.CompletedTask;
        }
    }

    private sealed class InMemoryTransfers : IBudgetTransferRepository
    {
        public readonly List<BudgetTransfer> Transfers = [];

        public Task<BudgetTransfer> CreateAsync(BudgetTransfer transfer)
        {
            SetId(transfer, Transfers.Count + 1);
            Transfers.Add(transfer);
            return Task.FromResult(transfer);
        }

        public Task<IEnumerable<BudgetTransfer>> GetByMonthAsync(DateOnly month)
            => Task.FromResult<IEnumerable<BudgetTransfer>>(Transfers.Where(t => t.Month == month).ToList());

        public Task<BudgetTransfer?> GetByIdAsync(int id) => Task.FromResult(Transfers.FirstOrDefault(t => t.Id == id));

        public Task DeleteAsync(int id)
        {
            Transfers.RemoveAll(t => t.Id == id);
            return Task.CompletedTask;
        }
    }

    private sealed record Setup(AnalystBudgetActions Actions, InMemoryBudgets Budgets, InMemoryTransfers Transfers);

    private static ExpenseSuperCategory Super(int id, string name)
    {
        var super = ExpenseSuperCategory.Create(name, "#fff", "pricetag");
        SetId(super, id);
        return super;
    }

    private static Setup Create(IEnumerable<ExpenseCategory>? extraCategories = null, IEnumerable<ExpenseSuperCategory>? extraSupers = null, params Budget[] budgets)
    {
        var categories = Categories.Concat(extraCategories ?? []).ToList();
        var supers = new List<ExpenseSuperCategory> { Super(PersonalId, "Personales"), Super(HomeId, "Casa") };
        supers.AddRange(extraSupers ?? []);

        var budgetRepository = new InMemoryBudgets(categories, supers);
        budgetRepository.Budgets.AddRange(budgets);
        var transfers = new InMemoryTransfers();

        var categoryRepository = new Mock<IExpenseCategoryRepository>();
        categoryRepository.Setup(r => r.GetByUserAsync()).ReturnsAsync(categories);
        categoryRepository.Setup(r => r.GetByIdAsync(It.IsAny<int>())).ReturnsAsync((int id) => categories.FirstOrDefault(c => c.Id == id));
        var superRepository = new Mock<IExpenseSuperCategoryRepository>();
        superRepository.Setup(r => r.GetByUserAsync()).ReturnsAsync(supers);
        superRepository.Setup(r => r.GetByIdAsync(It.IsAny<int>())).ReturnsAsync((int id) => supers.FirstOrDefault(s => s.Id == id));

        var services = new ServiceCollection();
        services.AddSingleton<ILoggerFactory>(NullLoggerFactory.Instance);
        services.AddMediatR(cfg => cfg.RegisterServicesFromAssemblyContaining<CreateBudgetRequest>());
        services.AddSingleton<IBudgetRepository>(budgetRepository);
        services.AddSingleton<IBudgetTransferRepository>(transfers);
        services.AddSingleton(categoryRepository.Object);
        services.AddSingleton(superRepository.Object);
        services.AddSingleton(Mock.Of<IUserSettingsRepository>());
        services.AddSingleton(Mock.Of<IUnitOfWork>());
        services.AddScoped<AnalystBudgetActions>();

        var actions = services.BuildServiceProvider().CreateScope().ServiceProvider.GetRequiredService<AnalystBudgetActions>();
        return new Setup(actions, budgetRepository, transfers);
    }

    [Fact]
    public async Task SetBudget_ForACategoryWithoutOne_ShouldCreateItAsVariable()
    {
        var setup = Create();

        var result = await setup.Actions.SetBudgetAsync("taxis", 400m, null, null, null);

        result.Should().Be("Listo: creé el presupuesto de Taxis: S/400.00 al mes, variable, sin tope semanal.");
        setup.Actions.Changed.Should().BeTrue();
        var created = setup.Budgets.Budgets.Single();
        created.CategoryId.Should().Be(Taxi.Id);
        created.Kind.Should().Be(BudgetKind.Variable);
    }

    [Fact]
    public async Task SetBudget_WithOnlyAWeeklyCap_ShouldKeepTheMonthlyAmount()
    {
        var setup = Create(budgets: ForCategory(1, FoodOut, 500m));

        var result = await setup.Actions.SetBudgetAsync("Comida Afuera", null, null, 120m, null);

        result.Should().Be("Listo: Comida afuera pasó de S/500.00 al mes, variable, sin tope semanal a S/500.00 al mes, variable, con tope de S/120.00 por semana.");
        var budget = setup.Budgets.Budgets.Single();
        budget.Amount.Should().Be(500m);
        budget.WeeklyAmount.Should().Be(120m);
    }

    [Fact]
    public async Task SetBudget_AsFixed_ShouldDropTheWeeklyCap()
    {
        var setup = Create(budgets: ForCategory(1, Rent, 1800m, BudgetKind.Variable, weekly: 450m));

        await setup.Actions.SetBudgetAsync("alquiler", null, "Fijo", null, null);

        var budget = setup.Budgets.Budgets.Single();
        budget.Kind.Should().Be(BudgetKind.Fixed);
        budget.WeeklyAmount.Should().BeNull();
        budget.Amount.Should().Be(1800m);
    }

    [Fact]
    public async Task SetBudget_CategoryAsVariable_ShouldSayItsFixedSuperCategoryBecameVariable()
    {
        var setup = Create(budgets: [ForSuper(1, PersonalId, "Personales", 900m, BudgetKind.Fixed), ForCategory(2, Taxi, 200m, BudgetKind.Fixed)]);

        var result = await setup.Actions.SetBudgetAsync("Taxis", null, "variable", null, null);

        result.Should().Contain("Personales pasó de fijo a variable");
        setup.Budgets.Budgets.Single(b => b.Id == 1).Kind.Should().Be(BudgetKind.Variable);
    }

    [Fact]
    public async Task SetBudget_SuperCategoryAsFixed_WithAVariableCategoryInside_ShouldSayItStayedVariable()
    {
        var setup = Create(budgets: [ForSuper(1, PersonalId, "Personales", 900m), ForCategory(2, Taxi, 200m)]);

        var result = await setup.Actions.SetBudgetAsync("Personales", null, "fijo", null, null);

        result.Should().Contain("Quedó variable y no fijo");
        setup.Budgets.Budgets.Single(b => b.Id == 1).Kind.Should().Be(BudgetKind.Variable);
    }

    [Fact]
    public async Task SetBudget_WithWeeklyZero_ShouldRemoveTheCap()
    {
        var setup = Create(budgets: ForCategory(1, FoodOut, 500m, BudgetKind.Variable, weekly: 125m));

        await setup.Actions.SetBudgetAsync("Comida afuera", null, null, 0m, null);

        setup.Budgets.Budgets.Single().WeeklyAmount.Should().BeNull();
    }

    [Fact]
    public async Task SetBudget_WhenNothingChanges_ShouldSaySoAndNotFlagAChange()
    {
        var setup = Create(budgets: ForCategory(1, FoodOut, 500m));

        var result = await setup.Actions.SetBudgetAsync("Comida afuera", 500m, "variable", null, null);

        result.Should().StartWith("Comida afuera ya estaba así");
        setup.Actions.Changed.Should().BeFalse();
    }

    [Fact]
    public async Task SetBudget_ForAnUnknownName_ShouldNotChangeAnything()
    {
        var setup = Create();

        var result = await setup.Actions.SetBudgetAsync("Gimnasio", 100m, null, null, null);

        result.Should().Contain("No encontré «Gimnasio»");
        setup.Actions.Changed.Should().BeFalse();
        setup.Budgets.Budgets.Should().BeEmpty();
    }

    [Fact]
    public async Task SetBudget_ForACategoryInAPool_ShouldExplainWhyNot()
    {
        var setup = Create(budgets: Pool(1, "Comida y salidas", 500m, null, FoodOut, GoingOut));

        var result = await setup.Actions.SetBudgetAsync("Salidas", 200m, null, null, null);

        result.Should().Be("No se pudo: Esa categoría ya está en el fondo Comida y salidas. No cambié nada más.");
        setup.Actions.Changed.Should().BeFalse();
    }

    [Fact]
    public async Task SetBudget_WithANameThatIsACategoryAndASuperCategory_ShouldAskWhichOne()
    {
        var setup = Create(extraCategories: [Category(6, "Casa", HomeId)]);

        var ambiguous = await setup.Actions.SetBudgetAsync("Casa", 2000m, null, null, null);
        var withScope = await setup.Actions.SetBudgetAsync("Casa", 2000m, null, null, "super categoria");

        ambiguous.Should().Contain("indica cuál con scope");
        withScope.Should().StartWith("Listo: creé el presupuesto de Casa");
        setup.Budgets.Budgets.Single().SuperCategoryId.Should().Be(HomeId);
    }

    [Fact]
    public async Task SetSharedBudget_ShouldReplaceTheOwnBudgetsOfItsCategories()
    {
        var setup = Create(budgets: [ForCategory(1, FoodOut, 300m), ForCategory(2, GoingOut, 200m), ForCategory(3, Taxi, 500m)]);

        var result = await setup.Actions.SetSharedBudgetAsync("Comida y salidas", ["comida afuera", "Salidas"], 500m, null, 125m);

        result.Should().Be(
            "Listo: creé el fondo compartido Comida y salidas (Comida afuera, Salidas): S/500.00 al mes, variable, con tope de S/125.00 por semana. " +
            "Quité el presupuesto propio de Comida afuera (S/300.00) y Salidas (S/200.00): ahora gastan del fondo.");
        setup.Budgets.Budgets.Should().HaveCount(2);
        var pool = setup.Budgets.Budgets.Single(b => b.IsPool);
        pool.PoolCategories.Select(c => c.Id).Should().BeEquivalentTo([FoodOut.Id, GoingOut.Id]);
        pool.WeeklyAmount.Should().Be(125m);
        setup.Budgets.Budgets.Should().ContainSingle(b => b.CategoryId == Taxi.Id);
    }

    [Fact]
    public async Task SetSharedBudget_WithCategoriesOfDifferentGroups_ShouldNotRemoveAnything()
    {
        var setup = Create(budgets: [ForCategory(1, FoodOut, 300m), ForCategory(2, Rent, 1800m)]);

        var result = await setup.Actions.SetSharedBudgetAsync("Mezcla", ["Comida afuera", "Alquiler"], 2000m, null, null);

        result.Should().StartWith("No se pudo: Las categorías de un fondo tienen que ser de la misma super categoría.");
        setup.Budgets.Budgets.Should().HaveCount(2);
        setup.Actions.Changed.Should().BeFalse();
    }

    [Fact]
    public async Task SetSharedBudget_ForAnExistingPool_ShouldAddACategoryAndKeepTheRest()
    {
        var setup = Create(budgets: [Pool(1, "Comida y salidas", 500m, 125m, FoodOut, GoingOut), ForCategory(2, Taxi, 400m)]);

        var result = await setup.Actions.SetSharedBudgetAsync("comida y salidas", ["Comida afuera", "Salidas", "Taxis"], 900m, null, null);

        result.Should().StartWith("Listo: el fondo Comida y salidas (Comida afuera, Salidas, Taxis) pasó de S/500.00 al mes, variable, con tope de S/125.00 por semana a S/900.00 al mes, variable, con tope de S/125.00 por semana.");
        var pool = setup.Budgets.Budgets.Single();
        pool.PoolCategories.Should().HaveCount(3);
        pool.Amount.Should().Be(900m);
    }

    [Fact]
    public async Task MoveBudget_ShouldMoveOnlyThisMonthAndSayWhatIsLeft()
    {
        var setup = Create(budgets: [ForCategory(1, Taxi, 500m), Pool(2, "Comida y salidas", 500m, null, FoodOut, GoingOut)]);

        var result = await setup.Actions.MoveBudgetAsync("Taxis", "Comida y salidas", 50m);

        result.Should().Be(
            "Listo: moví S/50.00 de Taxis a Comida y salidas solo por este mes. Este mes Taxis queda con S/450.00 y " +
            "Comida y salidas con S/550.00; el mes que viene cada uno vuelve a su monto.");
        setup.Transfers.Transfers.Should().ContainSingle(t => t.FromBudgetId == 1 && t.ToBudgetId == 2 && t.Amount == 50m);
    }

    [Fact]
    public async Task MoveBudget_MoreThanTheBudgetHas_ShouldNotMoveAnything()
    {
        var setup = Create(budgets: [ForCategory(1, Taxi, 500m), ForCategory(2, FoodOut, 300m)]);

        var result = await setup.Actions.MoveBudgetAsync("Taxis", "Comida afuera", 600m);

        result.Should().Be("No se pudo: De Taxis puedes mover hasta S/500.00 ese mes. No cambié nada más.");
        setup.Transfers.Transfers.Should().BeEmpty();
        setup.Actions.Changed.Should().BeFalse();
    }

    [Fact]
    public async Task DeleteBudget_ShouldRemoveIt()
    {
        var setup = Create(budgets: [ForCategory(1, Gifts, 100m)]);

        var result = await setup.Actions.DeleteBudgetAsync("regalos", null);

        result.Should().Be("Listo: quité el presupuesto de Regalos (S/100.00 al mes, variable, sin tope semanal).");
        setup.Budgets.Budgets.Should().BeEmpty();
        setup.Actions.Changed.Should().BeTrue();
    }
}
