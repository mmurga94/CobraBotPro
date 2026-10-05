using CobraBotPro.Application.PaymentMethodServices.GetPaymentMethods.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PaymentMethodServices.GetPaymentMethods.RequestAndHandler;

public class GetPaymentMethodsHandler(IPaymentMethodRepository paymentMethodRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<GetPaymentMethodsRequest, IEnumerable<GetPaymentMethodsResponse>>
{
    public async Task<IEnumerable<GetPaymentMethodsResponse>> Handle(GetPaymentMethodsRequest request, CancellationToken cancellationToken)
    {
        var methods = (await paymentMethodRepository.GetByUserAsync()).ToList();

        // Efectivo siempre está entre las opciones: se crea la primera vez que se piden.
        if (!methods.Any(m => m.Type == PaymentMethodType.Cash))
        {
            methods.Add(await paymentMethodRepository.CreateAsync(PaymentMethod.Create("Efectivo", PaymentMethodType.Cash)));
            await unitOfWork.SaveChangesAsync();
        }

        // Efectivo primero; el resto queda por nombre, como lo trae el repositorio.
        return methods
            .OrderBy(m => m.Type != PaymentMethodType.Cash)
            .Select(m => new GetPaymentMethodsResponse { Id = m.Id, Name = m.Name, Type = m.Type });
    }
}
