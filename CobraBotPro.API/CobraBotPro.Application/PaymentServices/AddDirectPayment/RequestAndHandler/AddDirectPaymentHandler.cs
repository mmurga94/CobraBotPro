using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.PaymentServices.AddDirectPayment.Models;
using CobraBotPro.Domain.AccountsReceivableAggregate.Enums;
using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Domain.RepositoryInterfaces.Params;
using MediatR;

namespace CobraBotPro.Application.PaymentServices.AddDirectPayment.RequestAndHandler;

public class AddDirectPaymentHandler(
    IPaymentRepository paymentRepository,
    IAccountsReceivableRepository accountsReceivableRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<AddDirectPaymentRequest, CommandResponse<AddDirectPaymentResponse>>
{
    public async Task<CommandResponse<AddDirectPaymentResponse>> Handle(
        AddDirectPaymentRequest request,
        CancellationToken cancellationToken)
    {
        IEnumerable<AccountsReceivable> debts = await accountsReceivableRepository.GetAccountsReceivableByDebtorIdAsync(
            new GetByDebtorIdParams { DebtorId = request.DebtorId });
        AccountsReceivable? targetDebt = debts.FirstOrDefault(ar => ar.Id == request.AccountsReceivableId);

        if (targetDebt == null)
        {
            return CommandResponse.Failure<AddDirectPaymentResponse>("Cuenta por cobrar no encontrada", ErrorType.NotFound);
        }

        Result<decimal, AccountReceivableError> result = targetDebt.AddPayment(request.Amount);

        if(result.IsFailure)
        {
            return CommandResponse.Failure<AddDirectPaymentResponse>(result.Error.GetMessage(), ErrorType.BadRequest);
        }

        var payment = Payment.CreateDirect(request.DebtorId, request.Amount, request.Description);
        var application = PaymentApplication.Create(payment.Id, request.AccountsReceivableId, request.Amount);
        payment.Applications.Add(application);

        await paymentRepository.CreatePaymentAsync(payment);
        await unitOfWork.SaveChangesAsync();

        var response = new AddDirectPaymentResponse
        {
            PaymentId = payment.Id,
            Amount = payment.TotalAmount,
            PaymentDate = payment.PaymentDate,
            AccountsReceivableId = targetDebt.Id,
            AccountDescription = targetDebt.Description,
            RemainingBalance = targetDebt.GetBalance(),
        };

        return CommandResponse.Success<AddDirectPaymentResponse>(response);
    }
}