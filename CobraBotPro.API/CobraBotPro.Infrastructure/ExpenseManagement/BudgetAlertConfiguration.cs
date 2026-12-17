using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class BudgetAlertConfiguration : IEntityTypeConfiguration<BudgetAlert>
{
    public void Configure(EntityTypeBuilder<BudgetAlert> builder)
    {
        builder.ToTable("BudgetAlerts");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Id)
            .ValueGeneratedOnAdd();

        builder.Property(a => a.UserId)
            .IsRequired();

        builder.HasIndex(a => new { a.BudgetId, a.Period, a.PeriodStart, a.Level })
            .IsUnique();

        builder.HasIndex(a => a.UserId);

        builder.HasOne<Budget>()
            .WithMany()
            .HasForeignKey(a => a.BudgetId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
