using CobraBotPro.Application.Common;
using CobraBotPro.Application.PaymentMethodServices.CreatePaymentMethod.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PaymentMethodServices.CreatePaymentMethod.RequestAndHandler;

public class CreatePaymentMethodHandler(IPaymentMethodRepository paymentMethodRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreatePaymentMethodRequest, CommandResponse<CreatePaymentMethodResponse>>
{
    public async Task<CommandResponse<CreatePaymentMethodResponse>> Handle(CreatePaymentMethodRequest request, CancellationToken cancellationToken)
    {
        PaymentMethod created = await paymentMethodRepository.CreateAsync(PaymentMethod.Create(request.Name, request.Type));
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreatePaymentMethodResponse { PaymentMethodId = created.Id });
    }
}
