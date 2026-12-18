using CobraBotPro.Application.Services;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.Services;

internal class UserDataEraser(CobraBotProDbContext dbContext) : IUserDataEraser
{
    public async Task EraseCurrentUserDataAsync(CancellationToken cancellationToken = default)
    {
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        // Orden hijos -> padres para respetar las FKs (Restrict en Payment->Debtor y
        // PaymentApplication->AR). Cada DbSet ya viene acotado al usuario actual por los
        // global query filters del DbContext.
        await dbContext.PaymentApplications.ExecuteDeleteAsync(cancellationToken);
        await dbContext.Payments.ExecuteDeleteAsync(cancellationToken);
        await dbContext.AccountsReceivables.ExecuteDeleteAsync(cancellationToken);
        // Las plantillas de reparto (sus partes caen por cascade), antes que los deudores a los que apuntan.
        await dbContext.SplitTemplates.ExecuteDeleteAsync(cancellationToken);
        await dbContext.Debtors.ExecuteDeleteAsync(cancellationToken);

        // Gastos: al borrar Expenses/ExpenseTags el join ExpenseTagAssignments cae por cascade.
        await dbContext.Expenses.ExecuteDeleteAsync(cancellationToken);
        // Los consumos detectados en los correos (comercio, monto, tarjeta). Antes que los medios de pago y las
        // categorías a los que apuntan.
        await dbContext.PendingExpenses.ExecuteDeleteAsync(cancellationToken);
        await dbContext.ExpenseTags.ExecuteDeleteAsync(cancellationToken);
        await dbContext.ExpenseTemplates.ExecuteDeleteAsync(cancellationToken);
        await dbContext.PaymentMethods.ExecuteDeleteAsync(cancellationToken);
        // Los fondos compartidos no cuelgan de una categoría: se borran aparte. Sus movimientos, avisos y
        // categorías caen por cascade, igual que los presupuestos de las categorías al borrarlas.
        await dbContext.Budgets.ExecuteDeleteAsync(cancellationToken);
        await dbContext.ExpenseCategories.ExecuteDeleteAsync(cancellationToken);
        await dbContext.ExpenseSuperCategories.ExecuteDeleteAsync(cancellationToken);
        await dbContext.Incomes.ExecuteDeleteAsync(cancellationToken);
        await dbContext.SavingsGoals.ExecuteDeleteAsync(cancellationToken);

        // Sin la dirección, lo que su filtro de correo siga reenviando rebota en vez de crear pendientes.
        await dbContext.EmailForwardingAddresses.ExecuteDeleteAsync(cancellationToken);

        // El refresh token de Outlook. Sin la fila, las notificaciones que Graph mande hasta que caduque la
        // suscripción (7 días como máximo) no encuentran dueño y se ignoran.
        await dbContext.OutlookConnections.ExecuteDeleteAsync(cancellationToken);

        // Sin los tokens de sus teléfonos no le llegan más push.
        await dbContext.DeviceTokens.ExecuteDeleteAsync(cancellationToken);

        await dbContext.UserUsages.ExecuteDeleteAsync(cancellationToken);
        await dbContext.UserSettings.ExecuteDeleteAsync(cancellationToken);
        await dbContext.Subscriptions.ExecuteDeleteAsync(cancellationToken);
        await dbContext.RevenueCatSubscriptions.ExecuteDeleteAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);
    }
}
