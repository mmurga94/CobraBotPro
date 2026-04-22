using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

public class RevenueCatSubscriptionConfiguration : IEntityTypeConfiguration<RevenueCatSubscription>
{
    public void Configure(EntityTypeBuilder<RevenueCatSubscription> builder)
    {
        builder.HasKey(s => s.Id);

        builder.HasIndex(s => s.UserId).IsUnique();
        builder.HasIndex(s => s.RevenueCatAppUserId);

        builder.Property(s => s.RevenueCatAppUserId)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(s => s.EntitlementIdentifier)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(s => s.ProductIdentifier)
            .HasMaxLength(200);

        builder.Property(s => s.Store)
            .HasMaxLength(50);

        builder.Property(s => s.IsActive).IsRequired();
        builder.Property(s => s.LastSyncedAt).IsRequired();
        builder.Property(s => s.CreatedAt).IsRequired();
        builder.Property(s => s.UpdatedAt).IsRequired();
    }
}
