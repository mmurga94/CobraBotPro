using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class BudgetTransferConfiguration : IEntityTypeConfiguration<BudgetTransfer>
{
    public void Configure(EntityTypeBuilder<BudgetTransfer> builder)
    {
        builder.ToTable("BudgetTransfers");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Id)
            .ValueGeneratedOnAdd();

        builder.Property(t => t.UserId)
            .IsRequired();

        builder.Property(t => t.Amount)
            .IsRequired()
            .HasPrecision(18, 2);

        builder.HasIndex(t => new { t.UserId, t.Month });

        // Si se borra uno de los dos presupuestos, el movimiento ya no tiene sentido.
        builder.HasOne(t => t.FromBudget)
            .WithMany()
            .HasForeignKey(t => t.FromBudgetId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(t => t.ToBudget)
            .WithMany()
            .HasForeignKey(t => t.ToBudgetId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
