using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PaymentMethodServices.DeletePaymentMethod.RequestAndHandler;

public class DeletePaymentMethodHandler(IPaymentMethodRepository paymentMethodRepository)
    : IRequestHandler<DeletePaymentMethodRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeletePaymentMethodRequest request, CancellationToken cancellationToken)
    {
        await paymentMethodRepository.DeleteAsync(request.PaymentMethodId);
        return CommandResponse.Success(Unit.Value);
    }
}
