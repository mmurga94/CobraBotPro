using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.RegenerateEmailForwardingAddress.RequestAndHandler;

public class RegenerateEmailForwardingAddressHandler(
    IEmailForwardingAddressRepository addressRepository,
    IEmailForwardingDomain forwardingDomain,
    IBankEmailParserService parserService,
    IUnitOfWork unitOfWork)
    : IRequestHandler<RegenerateEmailForwardingAddressRequest, EmailForwardingResponse>
{
    public async Task<EmailForwardingResponse> Handle(RegenerateEmailForwardingAddressRequest request, CancellationToken cancellationToken)
    {
        var address = await addressRepository.GetForCurrentUserAsync();
        if (address is null)
        {
            address = EmailForwardingAddress.Create();
            await addressRepository.CreateAsync(address);
        }
        else
        {
            address.Regenerate();
        }

        await unitOfWork.SaveChangesAsync();

        return address.ToResponse(forwardingDomain, parserService.SenderDomains);
    }
}
