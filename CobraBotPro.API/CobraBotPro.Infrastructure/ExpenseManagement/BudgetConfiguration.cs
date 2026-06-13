using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class BudgetConfiguration : IEntityTypeConfiguration<Budget>
{
    public void Configure(EntityTypeBuilder<Budget> builder)
    {
        builder.ToTable("Budgets");
        builder.HasKey(b => b.Id);

        builder.Property(b => b.Id)
            .ValueGeneratedOnAdd();

        builder.Property(b => b.UserId)
            .IsRequired();

        builder.Property(b => b.Amount)
            .IsRequired();

        builder.HasIndex(b => b.UserId);

        builder.HasIndex(b => new { b.UserId, b.CategoryId })
            .IsUnique()
            .HasFilter("\"CategoryId\" IS NOT NULL");

        builder.HasIndex(b => new { b.UserId, b.SuperCategoryId })
            .IsUnique()
            .HasFilter("\"SuperCategoryId\" IS NOT NULL");

        builder.HasOne(b => b.Category)
            .WithMany()
            .HasForeignKey(b => b.CategoryId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(b => b.SuperCategory)
            .WithMany()
            .HasForeignKey(b => b.SuperCategoryId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
