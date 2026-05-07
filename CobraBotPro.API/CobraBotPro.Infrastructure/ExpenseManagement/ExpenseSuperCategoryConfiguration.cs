using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class ExpenseSuperCategoryConfiguration : IEntityTypeConfiguration<ExpenseSuperCategory>
{
    public void Configure(EntityTypeBuilder<ExpenseSuperCategory> builder)
    {
        builder.ToTable("ExpenseSuperCategories");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Id)
            .ValueGeneratedOnAdd();

        builder.Property(c => c.UserId)
            .IsRequired();

        builder.Property(c => c.Name)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(c => c.Color)
            .IsRequired()
            .HasMaxLength(7);

        builder.Property(c => c.Icon)
            .IsRequired()
            .HasMaxLength(50)
            .HasDefaultValue("pricetag");

        builder.HasIndex(c => c.UserId);

        builder.HasMany(c => c.Categories)
            .WithOne(e => e.SuperCategory)
            .HasForeignKey(e => e.SuperCategoryId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
