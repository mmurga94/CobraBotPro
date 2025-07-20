using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure;

public class CobraBotProDbContext(DbContextOptions<CobraBotProDbContext> options)
    : DbContext(options)
{
    public DbSet<User> Users { get; set; }

    public DbSet<Debtor> Debtors { get; set; }

    public DbSet<AccountsReceivable> AccountsReceivables { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(CobraBotProDbContext).Assembly);
    }
}
