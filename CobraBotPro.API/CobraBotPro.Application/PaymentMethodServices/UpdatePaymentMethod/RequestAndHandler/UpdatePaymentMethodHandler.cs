using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PaymentMethodServices.UpdatePaymentMethod.RequestAndHandler;

public class UpdatePaymentMethodHandler(IPaymentMethodRepository paymentMethodRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdatePaymentMethodRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdatePaymentMethodRequest request, CancellationToken cancellationToken)
    {
        PaymentMethod? paymentMethod = await paymentMethodRepository.GetByIdAsync(request.Id);

        if (paymentMethod is null)
            return CommandResponse.Failure<Unit>("Medio de pago no encontrado", ErrorType.NotFound);

        paymentMethod.Update(request.Name, request.Type);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
