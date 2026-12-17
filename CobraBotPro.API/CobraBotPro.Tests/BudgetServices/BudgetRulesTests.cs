using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Domain.Enums;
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

    [Fact]
    public void SuperKind_WhenACategoryInsideIsVariable_ShouldMakeTheFixedSuperVariable()
    {
        var personal = ForSuper(1, PersonalId, "Personales", 900m, BudgetKind.Fixed);
        var taxi = ForCategory(2, Taxi, 200m, BudgetKind.Variable);

        BudgetRules.MakeSuperVariableIfAnyInsideIs(taxi, [personal, taxi], Categories).Should().BeSameAs(personal);

        personal.Kind.Should().Be(BudgetKind.Variable);
        personal.WeeklyAmount.Should().BeNull();
    }

    [Fact]
    public void SuperKind_WhenEverythingInsideIsFixed_ShouldKeepTheSuperFixed()
    {
        var personal = ForSuper(1, PersonalId, "Personales", 900m, BudgetKind.Fixed);
        var taxi = ForCategory(2, Taxi, 200m, BudgetKind.Fixed);
        var rent = ForCategory(3, Rent, 1200m, BudgetKind.Variable);

        BudgetRules.MakeSuperVariableIfAnyInsideIs(personal, [personal, taxi, rent], Categories).Should().BeNull();

        personal.Kind.Should().Be(BudgetKind.Fixed);
    }

    [Fact]
    public void SuperKind_WhenTheSuperIsSetFixedWithAVariablePoolInside_ShouldStayVariable()
    {
        var personal = ForSuper(1, PersonalId, "Personales", 900m, BudgetKind.Fixed);
        var pool = Pool(2, "Comida y salidas", 500m, null, FoodOut, GoingOut);

        BudgetRules.MakeSuperVariableIfAnyInsideIs(personal, [pool], Categories).Should().BeSameAs(personal);

        personal.Kind.Should().Be(BudgetKind.Variable);
    }
}
