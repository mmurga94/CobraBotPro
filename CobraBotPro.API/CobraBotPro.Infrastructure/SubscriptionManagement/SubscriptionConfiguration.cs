using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

public class SubscriptionConfiguration : IEntityTypeConfiguration<Subscription>
{
    public void Configure(EntityTypeBuilder<Subscription> builder)
    {
        builder.HasKey(s => s.Id);

        builder.Property(s => s.LemonSqueezySubscriptionId)
            .IsRequired()
            .HasMaxLength(100);

        builder.HasIndex(s => s.LemonSqueezySubscriptionId)
            .IsUnique();

        builder.HasIndex(s => s.UserId);

        builder.Property(s => s.Status)
            .IsRequired();

        builder.Property(s => s.CurrentPeriodEnd);

        builder.Property(s => s.CreatedAt)
            .IsRequired();

        builder.Property(s => s.UpdatedAt)
            .IsRequired();
    }
}
