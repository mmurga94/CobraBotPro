using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class PaymentMethodConfiguration : IEntityTypeConfiguration<PaymentMethod>
{
    public void Configure(EntityTypeBuilder<PaymentMethod> builder)
    {
        builder.ToTable("PaymentMethods");
        builder.HasKey(m => m.Id);

        builder.Property(m => m.Id)
            .ValueGeneratedOnAdd();

        builder.Property(m => m.UserId)
            .IsRequired();

        builder.Property(m => m.Name)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(m => m.Type)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(m => m.MatchKey)
            .HasMaxLength(100)
            .IsRequired(false);

        builder.HasIndex(m => m.UserId);

        // Dos ingestas en paralelo (notificaciones de Gmail seguidas) no pueden crear dos veces la
        // misma tarjeta: la segunda falla y sus correos se reprocesan en la próxima notificación.
        // Los creados a mano no tienen huella, y en Postgres los NULL no chocan entre sí.
        builder.HasIndex(m => new { m.UserId, m.MatchKey }).IsUnique();
    }
}
