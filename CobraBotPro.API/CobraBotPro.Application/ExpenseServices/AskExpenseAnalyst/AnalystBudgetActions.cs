using System.Globalization;
using System.Text;
using CobraBotPro.Application.BudgetServices.BudgetTransfers.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.BudgetServices.CreateBudget.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.DeleteBudget.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.UpdateBudget.RequestAndHandler;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;

/// <summary>
/// Lo que el analista cambia en los presupuestos cuando el usuario se lo pide ("aplícalo"): crear o cambiar uno,
/// armar un fondo compartido, quitarlo y mover plata entre partidas este mes. Pasa por los mismos handlers que la
/// app, con sus validaciones. Cada método devuelve el texto que lee el modelo: qué cambió (antes y después) o por
/// qué no se pudo. Los presupuestos se buscan por nombre, como los ve el modelo en el contexto y en get_budgets.
/// Scoped: <see cref="Changed"/> dice si en esta pregunta se cambió algo.
/// </summary>
public class AnalystBudgetActions(
    IMediator mediator,
    IBudgetRepository budgetRepository,
    IBudgetTransferRepository transferRepository,
    IExpenseCategoryRepository categoryRepository,
    IExpenseSuperCategoryRepository superCategoryRepository,
    IUserSettingsRepository userSettingsRepository)
{
    public bool Changed { get; private set; }

    private string? currency;

    /// <summary>
    /// Crea el presupuesto de una categoría o super categoría, o cambia el de una categoría, super categoría o fondo.
    /// Lo que viene null queda como está; <paramref name="weeklyAmount"/> 0 quita el tope semanal.
    /// </summary>
    public async Task<string> SetBudgetAsync(string target, decimal? monthlyAmount, string? kind, decimal? weeklyAmount, string? scope)
    {
        if (ValidateInput(monthlyAmount, kind, weeklyAmount, out var newKind) is { } inputError) return inputError;

        var budgets = (await budgetRepository.GetByUserAsync()).ToList();
        var found = await FindAsync(target, scope, budgets);
        if (found.Error is { } error) return error;
        var fixedSupers = FixedSupers(budgets);

        if (found.Budget is not { } budget)
        {
            if (monthlyAmount is not { } amount)
                return $"{found.Name} no tiene presupuesto: para crearlo necesito el monto mensual.";

            var kindToCreate = newKind ?? BudgetKind.Variable;
            decimal? weekly = kindToCreate == BudgetKind.Fixed || weeklyAmount is null or 0 ? null : weeklyAmount;
            var created = await mediator.Send(new CreateBudgetRequest
            {
                CategoryId = found.Category?.Id,
                SuperCategoryId = found.SuperCategory?.Id,
                Amount = amount,
                Kind = kindToCreate,
                WeeklyAmount = weekly,
            });
            if (created.IsFailure) return NotDone(created.ErrorMessage);

            Changed = true;
            var saved = await budgetRepository.GetByIdAsync(created.Data!.BudgetId);
            return $"Listo: creé el presupuesto de {found.Name}: {await DescribeAsync(saved!.Amount, saved.Kind, saved.WeeklyAmount)}." +
                   SuperKindNote(kindToCreate, saved, fixedSupers);
        }

        var (finalKind, finalWeekly) = Merge(budget, newKind, weeklyAmount);
        var finalAmount = monthlyAmount ?? budget.Amount;
        var before = await DescribeAsync(budget.Amount, budget.Kind, budget.WeeklyAmount);
        var after = await DescribeAsync(finalAmount, finalKind, finalWeekly);
        if (before == after) return $"{found.Name} ya estaba así: {after}. No cambié nada.";

        var updated = await mediator.Send(new UpdateBudgetRequest
        {
            Id = budget.Id,
            Amount = finalAmount,
            Kind = finalKind,
            WeeklyAmount = finalWeekly,
        });
        if (updated.IsFailure) return NotDone(updated.ErrorMessage);

        Changed = true;
        var result = await budgetRepository.GetByIdAsync(budget.Id);
        return $"Listo: {found.Name} pasó de {before} a {await DescribeAsync(result!.Amount, result.Kind, result.WeeklyAmount)}." +
               SuperKindNote(finalKind, result, fixedSupers);
    }

    /// <summary>
    /// Crea un fondo compartido (varias categorías con un solo monto) o cambia uno que ya existe con ese nombre. Las
    /// categorías que tenían su propio presupuesto lo pierden: desde ahora gastan del fondo.
    /// </summary>
    public async Task<string> SetSharedBudgetAsync(string name, IReadOnlyCollection<string>? categoryNames, decimal? monthlyAmount, string? kind, decimal? weeklyAmount)
    {
        if (ValidateInput(monthlyAmount, kind, weeklyAmount, out var newKind) is { } inputError) return inputError;

        name = name.Trim();
        if (name.Length == 0) return "Dime el nombre del fondo.";
        if (name.Length > BudgetRules.MaxPoolNameLength)
            return $"El nombre del fondo puede tener hasta {BudgetRules.MaxPoolNameLength} caracteres.";

        var budgets = (await budgetRepository.GetByUserAsync()).ToList();
        var categories = (await categoryRepository.GetByUserAsync()).ToList();
        var pool = budgets.FirstOrDefault(b => b.IsPool && Same(b.Name, name));
        var fixedSupers = FixedSupers(budgets);

        List<ExpenseCategory>? chosen = null;
        if (categoryNames is { Count: > 0 })
        {
            chosen = [];
            foreach (var categoryName in categoryNames)
            {
                var category = categories.FirstOrDefault(c => Same(c.Name, categoryName));
                if (category is null) return $"No encontré la categoría «{categoryName.Trim()}». No cambié nada.";
                if (!chosen.Contains(category)) chosen.Add(category);
            }
        }

        if (pool is null)
        {
            if (chosen is null) return $"Para crear el fondo {name} necesito sus categorías.";
            if (monthlyAmount is null) return $"Para crear el fondo {name} necesito el monto mensual.";
        }

        var categoryIds = chosen?.Select(c => c.Id).ToList() ?? pool!.PoolCategories.Select(c => c.Id).ToList();

        // Las que tenían su propio presupuesto pasan al fondo. Se valida antes de quitar nada.
        var replaced = budgets.Where(b => b.CategoryId is { } id && categoryIds.Contains(id)).ToList();
        if (BudgetRules.ValidatePoolCategories(categoryIds, categories, budgets.Except(replaced), pool) is { } poolError)
            return NotDone(poolError);

        var (finalKind, finalWeekly) = pool is null
            ? (newKind ?? BudgetKind.Variable, weeklyAmount is null or 0 || newKind == BudgetKind.Fixed ? null : weeklyAmount)
            : Merge(pool, newKind, weeklyAmount);
        var finalAmount = monthlyAmount ?? pool!.Amount;
        // Antes de cambiar nada: la entidad que se actualiza es la misma.
        var before = pool is null ? null : await DescribeAsync(pool.Amount, pool.Kind, pool.WeeklyAmount);

        foreach (var own in replaced)
            await mediator.Send(new DeleteBudgetRequest { BudgetId = own.Id });

        CommandResponse<Unit> result = pool is null
            ? ToUnit(await mediator.Send(new CreateBudgetRequest
            {
                CategoryIds = categoryIds,
                Name = name,
                Amount = finalAmount,
                Kind = finalKind,
                WeeklyAmount = finalWeekly,
            }))
            : await mediator.Send(new UpdateBudgetRequest
            {
                Id = pool.Id,
                Amount = finalAmount,
                Kind = finalKind,
                WeeklyAmount = finalWeekly,
                CategoryIds = chosen is null ? null : categoryIds,
            });
        if (replaced.Count > 0 || result.IsSuccess) Changed = true;
        if (result.IsFailure) return NotDone(result.ErrorMessage);

        var categoryList = string.Join(", ", categories.Where(c => categoryIds.Contains(c.Id)).Select(c => c.Name));
        var sb = new StringBuilder(pool is null
            ? $"Listo: creé el fondo compartido {name} ({categoryList}): {await DescribeAsync(finalAmount, finalKind, finalWeekly)}."
            : $"Listo: el fondo {pool.Name} ({categoryList}) pasó de {before} a {await DescribeAsync(finalAmount, finalKind, finalWeekly)}.");
        if (replaced.Count > 0)
        {
            var removed = new List<string>();
            foreach (var own in replaced)
                removed.Add($"{own.Category?.Name} ({await MoneyAsync(own.Amount)})");
            sb.Append($" Quité el presupuesto propio de {string.Join(" y ", removed)}: ahora gastan del fondo.");
        }
        sb.Append(SuperKindNote(finalKind, null, fixedSupers));

        return sb.ToString();
    }

    /// <summary>Quita un presupuesto. El de una super categoría es solo el total del grupo: las de sus categorías quedan.</summary>
    public async Task<string> DeleteBudgetAsync(string target, string? scope)
    {
        var budgets = (await budgetRepository.GetByUserAsync()).ToList();
        var found = await FindAsync(target, scope, budgets);
        if (found.Error is { } error) return error;
        if (found.Budget is not { } budget) return $"{found.Name} no tiene presupuesto. No cambié nada.";

        var deleted = await mediator.Send(new DeleteBudgetRequest { BudgetId = budget.Id });
        if (deleted.IsFailure) return NotDone(deleted.ErrorMessage);

        Changed = true;
        return $"Listo: quité el presupuesto de {found.Name} ({await DescribeAsync(budget.Amount, budget.Kind, budget.WeeklyAmount)}).";
    }

    /// <summary>Pasa plata de un presupuesto a otro solo en el mes en curso.</summary>
    public async Task<string> MoveBudgetAsync(string from, string to, decimal amount)
    {
        var budgets = (await budgetRepository.GetByUserAsync()).ToList();
        var source = await FindAsync(from, null, budgets);
        if (source.Error is { } fromError) return fromError;
        var destination = await FindAsync(to, null, budgets);
        if (destination.Error is { } toError) return toError;
        if (source.Budget is null) return $"{source.Name} no tiene presupuesto del que mover. No cambié nada.";
        if (destination.Budget is null) return $"{destination.Name} no tiene presupuesto al que mover. No cambié nada.";

        var moved = await mediator.Send(new CreateBudgetTransferRequest
        {
            FromBudgetId = source.Budget.Id,
            ToBudgetId = destination.Budget.Id,
            Amount = amount,
        });
        if (moved.IsFailure) return NotDone(moved.ErrorMessage);
        Changed = true;

        var today = PeruClock.Today;
        var transfers = await transferRepository.GetByMonthAsync(new DateOnly(today.Year, today.Month, 1));
        var fromMonth = source.Budget.Amount + BudgetCalculator.Transferred(source.Budget.Id, transfers);
        var toMonth = destination.Budget.Amount + BudgetCalculator.Transferred(destination.Budget.Id, transfers);
        return $"Listo: moví {await MoneyAsync(Math.Round(amount, 2))} de {source.Name} a {destination.Name} solo por este mes. " +
               $"Este mes {source.Name} queda con {await MoneyAsync(fromMonth)} y {destination.Name} con {await MoneyAsync(toMonth)}; " +
               "el mes que viene cada uno vuelve a su monto.";
    }

    /// <summary>Un presupuesto (si tiene) y el nombre de lo que se encontró, o por qué no se encontró.</summary>
    private sealed record Found(
        string Name,
        Budget? Budget = null,
        ExpenseCategory? Category = null,
        ExpenseSuperCategory? SuperCategory = null,
        string? Error = null);

    private async Task<Found> FindAsync(string name, string? scope, List<Budget> budgets)
    {
        var wanted = ScopeOf(scope);
        name = name.Trim();

        var pool = wanted is null or "fondo" ? budgets.FirstOrDefault(b => b.IsPool && Same(b.Name, name)) : null;
        var category = wanted is null or "categoria"
            ? (await categoryRepository.GetByUserAsync()).FirstOrDefault(c => Same(c.Name, name))
            : null;
        var superCategory = wanted is null or "super"
            ? (await superCategoryRepository.GetByUserAsync()).FirstOrDefault(s => Same(s.Name, name))
            : null;

        var matches = new[] { pool is not null, category is not null, superCategory is not null }.Count(m => m);
        if (matches == 0)
            return new Found(name, Error: $"No encontré «{name}» entre las categorías, super categorías ni fondos del usuario. No cambié nada.");
        if (matches > 1)
            return new Found(name, Error: $"«{name}» es a la vez {(pool is not null ? "un fondo, " : "")}{(category is not null ? "una categoría, " : "")}{(superCategory is not null ? "una super categoría" : "")}: indica cuál con scope. No cambié nada.");

        if (pool is not null) return new Found(pool.Name ?? name, pool);
        if (category is not null)
            return new Found(category.Name, budgets.FirstOrDefault(b => b.CategoryId == category.Id), Category: category);
        return new Found(superCategory!.Name, budgets.FirstOrDefault(b => b.SuperCategoryId == superCategory.Id), SuperCategory: superCategory);
    }

    private static string? ScopeOf(string? scope)
    {
        if (string.IsNullOrWhiteSpace(scope)) return null;
        var key = Key(scope);
        if (key.Contains("super")) return "super";
        if (key.Contains("fondo") || key.Contains("shared") || key.Contains("pool")) return "fondo";
        return "categoria";
    }

    private static string? ValidateInput(decimal? monthlyAmount, string? kind, decimal? weeklyAmount, out BudgetKind? parsedKind)
    {
        parsedKind = null;
        if (monthlyAmount is <= 0) return "El monto mensual debe ser mayor a 0. No cambié nada.";
        if (weeklyAmount is < 0) return "El tope semanal no puede ser negativo (0 lo quita). No cambié nada.";
        if (string.IsNullOrWhiteSpace(kind)) return null;

        var key = Key(kind);
        if (key is "fijo" or "fixed") parsedKind = BudgetKind.Fixed;
        else if (key == "variable") parsedKind = BudgetKind.Variable;
        else return "El tipo es \"variable\" o \"fijo\". No cambié nada.";
        return null;
    }

    /// <summary>El tipo y el tope semanal que quedan: lo que no viene queda como estaba; 0 quita el tope; un fijo no lo tiene.</summary>
    private static (BudgetKind Kind, decimal? Weekly) Merge(Budget budget, BudgetKind? kind, decimal? weeklyAmount)
    {
        var finalKind = kind ?? budget.Kind;
        decimal? weekly = weeklyAmount switch
        {
            null => budget.WeeklyAmount,
            0 => null,
            var w => w,
        };
        return (finalKind, finalKind == BudgetKind.Fixed ? null : weekly);
    }

    private async Task<string> DescribeAsync(decimal amount, BudgetKind kind, decimal? weekly)
    {
        var text = $"{await MoneyAsync(amount)} al mes, {(kind == BudgetKind.Fixed ? "fijo" : "variable")}";
        if (kind == BudgetKind.Fixed) return text;
        return weekly is { } w ? $"{text}, con tope de {await MoneyAsync(w)} por semana" : $"{text}, sin tope semanal";
    }

    private async Task<string> MoneyAsync(decimal amount)
    {
        currency ??= ((await userSettingsRepository.GetByUserIdAsync()) ?? UserSettings.CreateDefault()).LocalCurrency.ToString();
        return AnalysisMoney.Format(amount, currency);
    }

    /// <summary>Las super categorías fijas: si después del cambio alguna es variable, fue por lo que tiene adentro.</summary>
    private static List<Budget> FixedSupers(IEnumerable<Budget> budgets)
        => budgets.Where(b => b.SuperCategoryId is not null && b.Kind == BudgetKind.Fixed).ToList();

    /// <summary>
    /// Una super categoría es fija solo si todo lo que tiene adentro es fijo (<see cref="BudgetRules.MakeSuperVariableIfAnyInsideIs"/>):
    /// dice si la que se pidió fija quedó variable, o si una que era fija pasó a variable por este cambio.
    /// </summary>
    private static string SuperKindNote(BudgetKind requested, Budget? result, IEnumerable<Budget> fixedSupersBefore)
    {
        if (result is { SuperCategoryId: not null, Kind: BudgetKind.Variable } && requested == BudgetKind.Fixed)
            return " Quedó variable y no fijo: alguna de sus categorías o fondos es variable, y una super categoría es fija solo si todo lo de adentro lo es.";

        var madeVariable = fixedSupersBefore.Where(b => b != result && b.Kind == BudgetKind.Variable).Select(BudgetCalculator.Name).ToList();
        return madeVariable.Count == 0
            ? string.Empty
            : $" {string.Join(" y ", madeVariable)} pasó de fijo a variable: si una categoría de la super categoría es variable, la super categoría también.";
    }

    private static string NotDone(string? reason) => $"No se pudo: {reason} No cambié nada más.";

    private static CommandResponse<Unit> ToUnit<T>(CommandResponse<T> response)
        => response.IsSuccess
            ? CommandResponse.Success(Unit.Value)
            : CommandResponse.Failure<Unit>(response.ErrorMessage ?? string.Empty, response.ErrorType ?? ErrorType.BadRequest);

    private static bool Same(string? a, string b) => a is not null && Key(a) == Key(b);

    /// <summary>Sin tildes, mayúsculas ni espacios de más: "cafe" es "Café".</summary>
    private static string Key(string text)
    {
        var decomposed = text.Trim().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);
        foreach (var c in decomposed)
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                sb.Append(c);
        return sb.ToString().ToLowerInvariant();
    }
}
