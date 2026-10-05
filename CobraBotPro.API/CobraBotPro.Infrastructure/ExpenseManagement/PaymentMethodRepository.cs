using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class PaymentMethodRepository(CobraBotProDbContext dbContext) : IPaymentMethodRepository
{
    public async Task<IEnumerable<PaymentMethod>> GetByUserAsync()
        => await dbContext.PaymentMethods
            .OrderBy(m => m.Name)
            .ToListAsync();

    public async Task<PaymentMethod?> GetByIdAsync(int id)
        => await dbContext.PaymentMethods.FirstOrDefaultAsync(m => m.Id == id);

    public async Task<PaymentMethod> CreateAsync(PaymentMethod paymentMethod)
        => (await dbContext.PaymentMethods.AddAsync(paymentMethod)).Entity;

    // Los gastos que lo usaban quedan sin medio de pago (FK con ON DELETE SET NULL).
    public async Task DeleteAsync(int id)
        => await dbContext.PaymentMethods
            .Where(m => m.Id == id)
            .ExecuteDeleteAsync();
}
