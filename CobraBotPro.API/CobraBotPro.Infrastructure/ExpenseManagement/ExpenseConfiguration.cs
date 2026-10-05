using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class ExpenseConfiguration : IEntityTypeConfiguration<Expense>
{
    public void Configure(EntityTypeBuilder<Expense> builder)
    {
        builder.ToTable("Expenses");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.Id)
            .ValueGeneratedOnAdd();

        builder.Property(e => e.UserId)
            .IsRequired();

        builder.Property(e => e.Amount)
            .IsRequired()
            .HasPrecision(18, 2);

        builder.Property(e => e.Description)
            .IsRequired()
            .HasMaxLength(500);

        builder.Property(e => e.Date)
            .IsRequired();

        builder.Property(e => e.Currency)
            .HasConversion<string>()
            .HasMaxLength(3)
            .HasDefaultValue(Domain.Enums.Currency.PEN);

        builder.Property(e => e.Detail)
            .HasMaxLength(200)
            .IsRequired(false);

        builder.Property(e => e.ExchangeRate)
            .HasPrecision(18, 4)
            .IsRequired(false);

        builder.Property(e => e.LocalCurrencyAmount)
            .HasPrecision(18, 4)
            .IsRequired(false);

        builder.HasIndex(e => e.UserId);
        builder.HasIndex(e => e.Date);

        builder.HasOne(e => e.PaymentMethod)
            .WithMany()
            .HasForeignKey(e => e.PaymentMethodId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasMany(e => e.Tags)
            .WithMany(t => t.Expenses)
            .UsingEntity(j => j.ToTable("ExpenseTagAssignments"));
    }
}
