using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.PendingExpenseManagement;

internal class PendingExpenseConfiguration : IEntityTypeConfiguration<PendingExpense>
{
    public void Configure(EntityTypeBuilder<PendingExpense> builder)
    {
        builder.ToTable("PendingExpenses");
        builder.HasKey(p => p.Id);

        builder.Property(p => p.Id)
            .ValueGeneratedOnAdd();

        builder.Property(p => p.UserId)
            .IsRequired();

        builder.Property(p => p.Source)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(p => p.ExternalId)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(p => p.Description)
            .IsRequired()
            .HasMaxLength(500);

        builder.Property(p => p.Amount)
            .IsRequired()
            .HasPrecision(18, 2);

        builder.Property(p => p.Date)
            .IsRequired();

        builder.Property(p => p.Currency)
            .HasConversion<string>()
            .HasMaxLength(3)
            .HasDefaultValue(Domain.Enums.Currency.PEN);

        builder.Property(p => p.Detail)
            .HasMaxLength(500)
            .IsRequired(false);

        builder.Property(p => p.Status)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(p => p.CreatedAt)
            .IsRequired();

        builder.HasOne(p => p.SuggestedCategory)
            .WithMany()
            .HasForeignKey(p => p.SuggestedCategoryId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(p => p.PaymentMethod)
            .WithMany()
            .HasForeignKey(p => p.PaymentMethodId)
            .OnDelete(DeleteBehavior.SetNull);

        // Idempotencia: el reenvío reintenta la entrega, y Outlook avisa de un correo y la recuperación lo
        // vuelve a listar.
        builder.HasIndex(p => new { p.UserId, p.ExternalId }).IsUnique();
        builder.HasIndex(p => new { p.UserId, p.Status });
    }
}
