using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.DebtorManagement;
internal class DebtorConfiguration : IEntityTypeConfiguration<Debtor>
{
    public void Configure(EntityTypeBuilder<Debtor> builder)
    {
        builder.ToTable("Debtors");
        builder.HasKey(d => d.Id);

        builder.Property(d => d.Id)
            .ValueGeneratedOnAdd();

        builder.Property(d => d.FirstName)
            .IsRequired()
            .HasMaxLength(20);

        builder.Property(d => d.LastName)
            .IsRequired()
            .HasMaxLength(35);

        builder.HasMany(d => d.AccountsReceivables)
            .WithOne()
            .HasForeignKey(ar => ar.DebtorId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
