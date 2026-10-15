using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.SendSetupSteps.RequestAndHandler;

public class SendSetupStepsHandler(
    IEmailForwardingAddressRepository addressRepository,
    IEmailForwardingDomain forwardingDomain,
    IEmailSender emailSender)
    : IRequestHandler<SendSetupStepsRequest>
{
    public async Task Handle(SendSetupStepsRequest request, CancellationToken cancellationToken)
    {
        var address = await addressRepository.GetForCurrentUserAsync()
            ?? throw new InvalidOperationException("El usuario pidió los pasos sin tener dirección de reenvío.");

        await emailSender.SendAsync(SetupStepsEmail.For(request.To, forwardingDomain.AddressFor(address.Token)), cancellationToken);
    }
}
