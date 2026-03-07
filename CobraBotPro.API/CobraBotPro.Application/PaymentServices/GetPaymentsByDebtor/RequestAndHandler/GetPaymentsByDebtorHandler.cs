using CobraBotPro.Application.PaymentServices.GetPaymentsByDebtor.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PaymentServices.GetPaymentsByDebtor.RequestAndHandler;

public class GetPaymentsByDebtorHandler(IPaymentRepository paymentRepository) 
    : IRequestHandler<GetPaymentsByDebtorRequest, GetPaymentsByDebtorResponse>
{
    public async Task<GetPaymentsByDebtorResponse> Handle(GetPaymentsByDebtorRequest request, CancellationToken cancellationToken)
    {
        var payments = await paymentRepository.GetPaymentsByDebtorAsync(request.DebtorId);
        
        var paymentsList = payments.ToList();
        
        if (!paymentsList.Any())
        {
            return new GetPaymentsByDebtorResponse
            {
                DebtorId = request.DebtorId,
                DebtorName = string.Empty,
                Payments = []
            };
        }

        var firstPayment = paymentsList.First();
        
        return new GetPaymentsByDebtorResponse
        {
            DebtorId = request.DebtorId,
            DebtorName = $"{firstPayment.Debtor.Name}",
            Payments = paymentsList.Select(payment => new PaymentSummaryDto
            {
                PaymentId = payment.Id,
                TotalAmount = payment.TotalAmount,
                PaymentDate = payment.PaymentDate,
                PaymentType = payment.Type.ToString(),
                Description = payment.Description,
                ApplicationsCount = payment.Applications.Count,
                Applications = payment.Applications.Select(app => new PaymentApplicationSummaryDto
                {
                    AccountsReceivableId = app.AccountsReceivableId,
                    AmountApplied = app.AmountApplied,
                    AccountsReceivableDescription = app.AccountsReceivable.Description
                }).ToList()
            }).ToList()
        };
    }
}