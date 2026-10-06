using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.EmailForwardingManagement;

internal class EmailForwardingAddressConfiguration : IEntityTypeConfiguration<EmailForwardingAddress>
{
    public void Configure(EntityTypeBuilder<EmailForwardingAddress> builder)
    {
        builder.ToTable("EmailForwardingAddresses");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Id)
            .ValueGeneratedOnAdd();

        builder.Property(a => a.UserId)
            .IsRequired();

        builder.Property(a => a.Token)
            .IsRequired()
            .HasMaxLength(32);

        builder.Property(a => a.CreatedAt)
            .IsRequired();

        builder.Property(a => a.ConfirmationCode)
            .HasMaxLength(20);

        builder.Property(a => a.ConfirmationUrl)
            .HasMaxLength(1000);

        builder.Property(a => a.ConfirmationRequestedBy)
            .HasMaxLength(320);

        // El webhook busca por token sin filtro de usuario. Una sola dirección por usuario.
        builder.HasIndex(a => a.Token).IsUnique();
        builder.HasIndex(a => a.UserId).IsUnique();
    }
}
