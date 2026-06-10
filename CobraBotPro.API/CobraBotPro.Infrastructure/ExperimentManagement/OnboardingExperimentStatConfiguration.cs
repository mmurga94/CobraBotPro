using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.ExperimentManagement;

internal class OnboardingExperimentStatConfiguration : IEntityTypeConfiguration<OnboardingExperimentStat>
{
    public void Configure(EntityTypeBuilder<OnboardingExperimentStat> builder)
    {
        builder.ToTable("OnboardingExperimentStats");

        builder.HasKey(s => s.Id);

        builder.Property(s => s.Variant)
            .IsRequired()
            .HasMaxLength(8);

        builder.Property(s => s.Viewed)
            .IsRequired()
            .HasDefaultValue(0);

        builder.Property(s => s.Converted)
            .IsRequired()
            .HasDefaultValue(0);

        builder.HasIndex(s => s.Variant)
            .IsUnique();

        // Las dos filas del experimento se siembran con la migración.
        builder.HasData(
            new OnboardingExperimentStat { Id = 1, Variant = "a", Viewed = 0, Converted = 0 },
            new OnboardingExperimentStat { Id = 2, Variant = "b", Viewed = 0, Converted = 0 });
    }
}
