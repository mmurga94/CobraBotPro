using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.PaymentManagement;

internal class PaymentApplicationConfiguration : IEntityTypeConfiguration<PaymentApplication>
{
    public void Configure(EntityTypeBuilder<PaymentApplication> builder)
    {
        builder.ToTable("PaymentApplications");
        builder.HasKey(pa => pa.Id);

        builder.Property(pa => pa.Id)
            .ValueGeneratedOnAdd();

        builder.Property(pa => pa.UserId)
            .IsRequired();

        builder.Property(pa => pa.PaymentId)
            .IsRequired();

        builder.Property(pa => pa.AccountsReceivableId)
            .IsRequired();

        builder.Property(pa => pa.AmountApplied)
            .IsRequired()
            .HasPrecision(18, 2);

        builder.Property(pa => pa.AppliedAt)
            .IsRequired();

        builder.HasIndex(pa => pa.UserId);
        builder.HasIndex(pa => pa.PaymentId);
        builder.HasIndex(pa => pa.AccountsReceivableId);

        builder.HasOne(pa => pa.Payment)
            .WithMany(p => p.Applications)
            .HasForeignKey(pa => pa.PaymentId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(pa => pa.AccountsReceivable)
            .WithMany(ar => ar.PaymentApplications)
            .HasForeignKey(pa => pa.AccountsReceivableId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}