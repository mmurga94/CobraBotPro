using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.PaymentManagement;

internal class PaymentRepository(CobraBotProDbContext dbContext) : IPaymentRepository
{
    public async Task<Payment> CreatePaymentAsync(Payment payment)
    {
        return (await dbContext.Payments.AddAsync(payment)).Entity;
    }

    public async Task<Payment?> GetPaymentByIdAsync(int paymentId)
    {
        return await dbContext.Payments
            .Include(p => p.Applications)
                .ThenInclude(pa => pa.AccountsReceivable)
            .Include(p => p.Debtor)
            .FirstOrDefaultAsync(p => p.Id == paymentId);
    }

    public async Task<IEnumerable<Payment>> GetPaymentsByDebtorAsync(int debtorId)
    {
        return await dbContext.Payments
            .Include(p => p.Debtor)
            .Include(p => p.Applications)
                .ThenInclude(pa => pa.AccountsReceivable)
            .Where(p => p.DebtorId == debtorId)
            .OrderByDescending(p => p.PaymentDate)
            .ToListAsync();
    }

    public async Task<IEnumerable<PaymentApplication>> GetPaymentHistoryByAccountReceivableAsync(int accountsReceivableId)
    {
        return await dbContext.PaymentApplications
            .Include(pa => pa.Payment)
            .Where(pa => pa.AccountsReceivableId == accountsReceivableId)
            .OrderBy(pa => pa.AppliedAt)
            .ToListAsync();
    }
}