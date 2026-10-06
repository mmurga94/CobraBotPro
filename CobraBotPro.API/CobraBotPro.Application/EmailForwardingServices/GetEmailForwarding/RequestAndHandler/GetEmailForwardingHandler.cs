using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.RequestAndHandler;

public class GetEmailForwardingHandler(
    IEmailForwardingAddressRepository addressRepository,
    IEmailForwardingDomain forwardingDomain,
    IBankEmailParserService parserService,
    IUnitOfWork unitOfWork)
    : IRequestHandler<GetEmailForwardingRequest, EmailForwardingResponse>
{
    public async Task<EmailForwardingResponse> Handle(GetEmailForwardingRequest request, CancellationToken cancellationToken)
    {
        // La dirección se crea la primera vez que el usuario la pide: no hay nada que activar.
        var address = await addressRepository.GetForCurrentUserAsync();
        if (address is null)
        {
            address = EmailForwardingAddress.Create();
            await addressRepository.CreateAsync(address);
            await unitOfWork.SaveChangesAsync();
        }

        return address.ToResponse(forwardingDomain, parserService.SenderDomains);
    }
}
