using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IPaymentMethodRepository
{
    Task<IEnumerable<PaymentMethod>> GetByUserAsync();
    Task<PaymentMethod?> GetByIdAsync(int id);
    Task<PaymentMethod> CreateAsync(PaymentMethod paymentMethod);
    Task DeleteAsync(int id);
}
