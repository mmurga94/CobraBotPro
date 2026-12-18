using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure;

public class CobraBotProDbContext(DbContextOptions<CobraBotProDbContext> options, ICurrentUserService currentUserService)
    : DbContext(options)
{
    public DbSet<Debtor> Debtors { get; set; }

    public DbSet<AccountsReceivable> AccountsReceivables { get; set; }

    public DbSet<Payment> Payments { get; set; }

    public DbSet<PaymentApplication> PaymentApplications { get; set; }

    public DbSet<Subscription> Subscriptions { get; set; }

    public DbSet<RevenueCatSubscription> RevenueCatSubscriptions { get; set; }

    public DbSet<UserUsage> UserUsages { get; set; }

    public DbSet<Expense> Expenses { get; set; }

    public DbSet<ExpenseCategory> ExpenseCategories { get; set; }

    public DbSet<UserSettings> UserSettings { get; set; }

    public DbSet<ExpenseTag> ExpenseTags { get; set; }

    public DbSet<ExpenseTemplate> ExpenseTemplates { get; set; }

    public DbSet<SplitTemplate> SplitTemplates { get; set; }

    public DbSet<Income> Incomes { get; set; }

    public DbSet<SavingsGoal> SavingsGoals { get; set; }

    public DbSet<ExpenseSuperCategory> ExpenseSuperCategories { get; set; }

    public DbSet<OnboardingExperimentStat> OnboardingExperimentStats { get; set; }

    public DbSet<Budget> Budgets { get; set; }
    public DbSet<BudgetTransfer> BudgetTransfers { get; set; }
    public DbSet<BudgetAlert> BudgetAlerts { get; set; }

    public DbSet<PendingExpense> PendingExpenses { get; set; }

    public DbSet<PendingExpenseEmail> PendingExpenseEmails { get; set; }

    public DbSet<DeviceToken> DeviceTokens { get; set; }

    public DbSet<PaymentMethod> PaymentMethods { get; set; }

    public DbSet<EmailForwardingAddress> EmailForwardingAddresses { get; set; }

    public DbSet<OutlookConnection> OutlookConnections { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(CobraBotProDbContext).Assembly);

        // Global Query Filters por UserId
        modelBuilder.Entity<Debtor>().HasQueryFilter(d => d.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<AccountsReceivable>().HasQueryFilter(ar => ar.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<Payment>().HasQueryFilter(p => p.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<PaymentApplication>().HasQueryFilter(pa => pa.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<Subscription>().HasQueryFilter(s => s.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<RevenueCatSubscription>().HasQueryFilter(s => s.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<UserUsage>().HasQueryFilter(u => u.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<Expense>().HasQueryFilter(e => e.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<ExpenseCategory>().HasQueryFilter(c => c.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<UserSettings>().HasQueryFilter(s => s.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<ExpenseTag>().HasQueryFilter(t => t.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<ExpenseTemplate>().HasQueryFilter(t => t.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<SplitTemplate>().HasQueryFilter(t => t.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<Income>().HasQueryFilter(i => i.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<SavingsGoal>().HasQueryFilter(g => g.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<ExpenseSuperCategory>().HasQueryFilter(c => c.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<Budget>().HasQueryFilter(b => b.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<BudgetTransfer>().HasQueryFilter(t => t.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<BudgetAlert>().HasQueryFilter(a => a.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<PendingExpense>().HasQueryFilter(p => p.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<PendingExpenseEmail>().HasQueryFilter(e => e.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<DeviceToken>().HasQueryFilter(d => d.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<PaymentMethod>().HasQueryFilter(m => m.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<EmailForwardingAddress>().HasQueryFilter(a => a.UserId == currentUserService.GetCurrentUserId());
        modelBuilder.Entity<OutlookConnection>().HasQueryFilter(c => c.UserId == currentUserService.GetCurrentUserId());
    }

    public override int SaveChanges()
    {
        SetUserIdForNewEntities();
        return base.SaveChanges();
    }

    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        SetUserIdForNewEntities();
        return await base.SaveChangesAsync(cancellationToken);
    }

    private void SetUserIdForNewEntities()
    {
        var currentUserId = currentUserService.GetCurrentUserId();

        var newEntities = ChangeTracker.Entries()
            .Where(e => e.State == EntityState.Added)
            .Where(e => e.Entity is IHasUserId)
            .ToList();

        foreach (var entity in newEntities)
        {
            var hasUserIdEntity = (IHasUserId)entity.Entity;
            hasUserIdEntity.UserId = currentUserId;
        }
    }
}
