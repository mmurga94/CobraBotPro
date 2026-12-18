using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.DebtorManagement;

internal class SplitTemplateConfiguration : IEntityTypeConfiguration<SplitTemplate>
{
    public void Configure(EntityTypeBuilder<SplitTemplate> builder)
    {
        builder.ToTable("SplitTemplates");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).ValueGeneratedOnAdd();
        builder.Property(t => t.UserId).IsRequired();

        // El mismo largo que la descripción de una deuda: el nombre se usa como "por qué te deben".
        builder.Property(t => t.Name).IsRequired().HasMaxLength(SplitTemplate.NameMaxLength);
        builder.Property(t => t.ConsumptionDescription).HasMaxLength(SplitTemplate.ConsumptionDescriptionMaxLength);
        builder.Property(t => t.MyAmount).IsRequired().HasPrecision(18, 2);

        builder.HasMany(t => t.Parts)
            .WithOne()
            .HasForeignKey(p => p.SplitTemplateId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(t => t.Parts).UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasIndex(t => t.UserId);
    }
}

internal class SplitTemplatePartConfiguration : IEntityTypeConfiguration<SplitTemplatePart>
{
    public void Configure(EntityTypeBuilder<SplitTemplatePart> builder)
    {
        builder.ToTable("SplitTemplateParts");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedOnAdd();
        builder.Property(p => p.Amount).IsRequired().HasPrecision(18, 2);

        // Si se elimina el deudor, sale de la plantilla (su parte la reparte de nuevo la app).
        builder.HasOne(p => p.Debtor)
            .WithMany()
            .HasForeignKey(p => p.DebtorId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(p => p.SplitTemplateId);
        builder.HasIndex(p => p.DebtorId);
    }
}
