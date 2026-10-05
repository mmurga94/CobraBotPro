using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.UserSettingsManagement;

internal class UserSettingsConfiguration : IEntityTypeConfiguration<UserSettings>
{
    public void Configure(EntityTypeBuilder<UserSettings> builder)
    {
        builder.ToTable("UserSettings");

        builder.HasKey(u => u.Id);

        builder.Property(u => u.UserId).IsRequired();

        builder.Property(u => u.LocalCurrency)
            .HasConversion<string>()
            .HasMaxLength(5)
            .HasDefaultValue(Currency.PEN);

        builder.Property(u => u.InitialSavings)
            .HasPrecision(18, 2);

        builder.HasIndex(u => u.UserId).IsUnique();
    }
}
