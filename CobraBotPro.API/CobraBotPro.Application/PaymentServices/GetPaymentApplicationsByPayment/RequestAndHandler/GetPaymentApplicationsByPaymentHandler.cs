using CobraBotPro.Application.PaymentServices.GetPaymentApplicationsByPayment.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PaymentServices.GetPaymentApplicationsByPayment.RequestAndHandler;

public class GetPaymentApplicationsByPaymentHandler(IPaymentRepository paymentRepository) 
    : IRequestHandler<GetPaymentApplicationsByPaymentRequest, GetPaymentApplicationsByPaymentResponse>
{
    public async Task<GetPaymentApplicationsByPaymentResponse> Handle(GetPaymentApplicationsByPaymentRequest request, CancellationToken cancellationToken)
    {
        var payment = await paymentRepository.GetPaymentByIdAsync(request.PaymentId);
        
        if (payment == null)
            throw new ArgumentException($"Payment with ID {request.PaymentId} not found");

        return new GetPaymentApplicationsByPaymentResponse
        {
            PaymentId = payment.Id,
            PaymentTotalAmount = payment.TotalAmount,
            PaymentDate = payment.PaymentDate,
            PaymentType = payment.Type.ToString(),
            DebtorName = $"{payment.Debtor.FirstName} {payment.Debtor.LastName}",
            Applications = payment.Applications.Select(app => new PaymentApplicationDto
            {
                AccountsReceivableId = app.AccountsReceivableId,
                AmountApplied = app.AmountApplied,
                AccountsReceivableDescription = app.AccountsReceivable.Description
            }).ToList()
        };
    }
}