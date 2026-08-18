using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.GmailManagement;

internal class GmailConnectionConfiguration : IEntityTypeConfiguration<GmailConnection>
{
    public void Configure(EntityTypeBuilder<GmailConnection> builder)
    {
        builder.ToTable("GmailConnections");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Id)
            .ValueGeneratedOnAdd();

        builder.Property(c => c.UserId)
            .IsRequired();

        builder.Property(c => c.EmailAddress)
            .IsRequired()
            .HasMaxLength(320);

        builder.Property(c => c.EncryptedRefreshToken)
            .IsRequired()
            .HasMaxLength(2000);

        builder.Property(c => c.LastHistoryId)
            .IsRequired();

        builder.Property(c => c.ConnectedAt)
            .IsRequired();

        // El webhook de Pub/Sub solo trae la dirección de correo, y busca sin filtro de usuario.
        builder.HasIndex(c => c.EmailAddress).IsUnique();
        builder.HasIndex(c => c.UserId).IsUnique();
    }
}
