using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IPaymentRepository
{
    Task<Payment> CreatePaymentAsync(Payment payment);
    Task<Payment?> GetPaymentByIdAsync(int paymentId);
    Task<IEnumerable<Payment>> GetPaymentsByDebtorAsync(int debtorId);
    Task<IEnumerable<PaymentApplication>> GetPaymentHistoryByAccountReceivableAsync(int accountsReceivableId);
}