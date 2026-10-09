using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.OutlookManagement;

internal class OutlookConnectionConfiguration : IEntityTypeConfiguration<OutlookConnection>
{
    public void Configure(EntityTypeBuilder<OutlookConnection> builder)
    {
        builder.ToTable("OutlookConnections");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Id)
            .ValueGeneratedOnAdd();

        builder.Property(c => c.UserId)
            .IsRequired();

        builder.Property(c => c.EmailAddress)
            .IsRequired()
            .HasMaxLength(320);

        // Los refresh tokens de Microsoft son bastante más largos que los de Google, y cifrados crecen más.
        builder.Property(c => c.EncryptedRefreshToken)
            .IsRequired()
            .HasMaxLength(8000);

        builder.Property(c => c.SubscriptionId)
            .HasMaxLength(100);

        builder.Property(c => c.LastSyncedAt)
            .IsRequired();

        builder.Property(c => c.ConnectedAt)
            .IsRequired();

        // El webhook de Graph solo trae el id de la suscripción, y busca sin filtro de usuario.
        builder.HasIndex(c => c.SubscriptionId).IsUnique();
        builder.HasIndex(c => c.UserId).IsUnique();
    }
}
