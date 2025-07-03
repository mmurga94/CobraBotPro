using CobraBotPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CobraBotPro.Infrastructure.AccountsReceivableManagement;

internal class AccountsReceivableConfiguration : IEntityTypeConfiguration<AccountsReceivable>
{
    public void Configure(EntityTypeBuilder<AccountsReceivable> builder)
    {
        builder.ToTable("AccountsReceivables");
        builder.HasKey(ar => ar.Id);

        builder.Property(ar => ar.Id)
            .ValueGeneratedOnAdd();

        builder.Property(ar => ar.UserId)
            .IsRequired();

        builder.Property(ar => ar.DebtorId)
            .IsRequired();

        builder.Property(ar => ar.Description)
            .IsRequired()
            .HasMaxLength(60);

        builder.Property(ar => ar.Amount)
            .IsRequired();

        builder.Property(ar => ar.AmountPaid)
            .IsRequired();

        builder.Property(ar => ar.CreatedAt)
            .IsRequired();

        builder.Property(ar => ar.DueDate);

        builder.Property(ar => ar.Paid)
            .IsRequired();

        builder.HasIndex(ar => ar.UserId);
        builder.HasIndex(ar => ar.DebtorId);
    }
}
