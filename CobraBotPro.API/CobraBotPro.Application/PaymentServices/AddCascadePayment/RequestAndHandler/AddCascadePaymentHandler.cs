using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.PaymentServices.AddCascadePayment.Models;
using CobraBotPro.Domain.AccountsReceivableAggregate.Enums;
using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Domain.RepositoryInterfaces.Params;
using MediatR;

namespace CobraBotPro.Application.PaymentServices.AddCascadePayment.RequestAndHandler;

public class AddCascadePaymentHandler(
    IPaymentRepository paymentRepository,
    IAccountsReceivableRepository accountsReceivableRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<AddCascadePaymentRequest, CommandResponse<AddCascadePaymentResponse>>
{
    public async Task<CommandResponse<AddCascadePaymentResponse>> Handle(
        AddCascadePaymentRequest request,
        CancellationToken cancellationToken)
    {
        if (request.TotalAmount <= 0)
        {
            return CommandResponse.Failure<AddCascadePaymentResponse>("El monto del pago debe ser mayor que cero", ErrorType.BadRequest);
        }

        Payment payment = Payment.CreateCascade(request.DebtorId, request.TotalAmount, request.Description);
        
        IEnumerable<AccountsReceivable> unpaidDebts = await accountsReceivableRepository
            .GetAccountsReceivableByDebtorIdAsync(new GetByDebtorIdParams { DebtorId = request.DebtorId });

        List<AccountsReceivable> orderedDebts = unpaidDebts
            .Where(ar => !ar.Paid)
            .OrderBy(ar => ar.DueDate ?? DateOnly.MaxValue)
            .ToList();

        if (!orderedDebts.Any())
        {
            return CommandResponse.Failure<AddCascadePaymentResponse>("No se encontraron deudas pendientes para este deudor", ErrorType.BadRequest);
        }

        // Validar que el monto total no exceda la suma de deudas impagas
        decimal totalUnpaidAmount = orderedDebts.Sum(d => d.GetBalance());

        if (request.TotalAmount > totalUnpaidAmount)
        {
            return CommandResponse.Failure<AddCascadePaymentResponse>("El monto total excede la suma de deudas pendientes", ErrorType.BadRequest);
        }

        decimal remainingAmount = request.TotalAmount;
        List<ApplicationDetail> applications = [];

        foreach (AccountsReceivable debt in orderedDebts)
        {
            if (remainingAmount <= 0) break;

            decimal debtBalance = debt.GetBalance();
            decimal amountToApply = Math.Min(remainingAmount, debtBalance);

            Result<decimal, AccountReceivableError> result = debt.AddPayment(amountToApply);

            if (result.IsFailure)
            {
                return CommandResponse.Failure<AddCascadePaymentResponse>(result.Error.GetMessage(), ErrorType.BadRequest);
            }

            PaymentApplication application = PaymentApplication.Create(payment.Id, debt.Id, amountToApply);
            payment.Applications.Add(application);

            applications.Add(new ApplicationDetail
            {
                AccountsReceivableId = debt.Id,
                AccountDescription = debt.Description,
                AmountApplied = amountToApply,
                RemainingBalance = debt.GetBalance()
            });

            remainingAmount -= amountToApply;
        }

        await paymentRepository.CreatePaymentAsync(payment);
        await unitOfWork.SaveChangesAsync();

        AddCascadePaymentResponse response = new()
        {
            PaymentId = payment.Id,
            TotalAmount = payment.TotalAmount,
            PaymentDate = payment.PaymentDate,
            Applications = applications
        };

        return CommandResponse.Success<AddCascadePaymentResponse>(response);
    }
}