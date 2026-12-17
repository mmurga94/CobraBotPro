using CobraBotPro.Application.BudgetServices.Common;
using FluentAssertions;
using static CobraBotPro.Application.Tests.BudgetServices.BudgetTestData;

namespace CobraBotPro.Application.Tests.BudgetServices;

public class BudgetRulesTests
{
    [Fact]
    public void Pool_WithCategoriesOfTheSameSuperCategory_ShouldBeValid()
    {
        BudgetRules.ValidatePoolCategories([FoodOut.Id, GoingOut.Id], Categories, []).Should().BeNull();
    }

    [Fact]
    public void Pool_WithCategoriesOfDifferentSuperCategories_ShouldBeRejected()
    {
        BudgetRules.ValidatePoolCategories([FoodOut.Id, Rent.Id], Categories, [])
            .Should().Be("Las categorías de un fondo tienen que ser de la misma super categoría.");
    }

    [Fact]
    public void Pool_WithACategoryThatHasItsOwnBudget_ShouldBeRejected()
    {
        BudgetRules.ValidatePoolCategories([FoodOut.Id, GoingOut.Id], Categories, [ForCategory(1, GoingOut, 100m)])
            .Should().Be("Salidas ya tiene su propio presupuesto.");
    }

    [Fact]
    public void Pool_WithACategoryOfAnotherPool_ShouldBeRejectedButNotWhenEditingThatSamePool()
    {
        var pool = Pool(1, "Comida y salidas", 500m, null, FoodOut, GoingOut);

        BudgetRules.ValidatePoolCategories([GoingOut.Id, Taxi.Id], Categories, [pool])
            .Should().Be("Salidas ya está en el fondo Comida y salidas.");
        BudgetRules.ValidatePoolCategories([FoodOut.Id, GoingOut.Id, Taxi.Id], Categories, [pool], editing: pool)
            .Should().BeNull();
    }

    [Fact]
    public void CategoryBudget_ForACategoryInAPool_ShouldBeRejected()
    {
        var pool = Pool(1, "Comida y salidas", 500m, null, FoodOut, GoingOut);

        BudgetRules.ValidateCategoryNotInPool(FoodOut.Id, [pool]).Should().Be("Esa categoría ya está en el fondo Comida y salidas.");
        BudgetRules.ValidateCategoryNotInPool(Taxi.Id, [pool]).Should().BeNull();
    }

    [Fact]
    public void WeeklyAmount_ShouldBePositiveWhenGiven()
    {
        BudgetRules.ValidateWeeklyAmount(null).Should().BeNull();
        BudgetRules.ValidateWeeklyAmount(0).Should().NotBeNull();
        BudgetRules.ValidateWeeklyAmount(125m).Should().BeNull();
    }
}
