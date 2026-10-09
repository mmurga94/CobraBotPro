using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.RecordForwardingConfirmationOpened.RequestAndHandler;

public class RecordForwardingConfirmationOpenedHandler(
    IEmailForwardingAddressRepository addressRepository,
    IEmailForwardingDomain forwardingDomain,
    IBankEmailParserService parserService,
    IUnitOfWork unitOfWork)
    : IRequestHandler<RecordForwardingConfirmationOpenedRequest, EmailForwardingResponse>
{
    public async Task<EmailForwardingResponse> Handle(RecordForwardingConfirmationOpenedRequest request, CancellationToken cancellationToken)
    {
        var address = await addressRepository.GetForCurrentUserAsync()
            ?? throw new InvalidOperationException("El usuario abrió una confirmación sin tener dirección de reenvío.");

        address.RecordConfirmationOpened();
        await unitOfWork.SaveChangesAsync();

        return address.ToResponse(forwardingDomain, parserService.SenderDomains);
    }
}
