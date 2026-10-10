using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.UserSettingsServices.SetAiConsent.RequestAndHandler;

public class SetAiConsentHandler(IUserSettingsRepository repository, IUnitOfWork unitOfWork)
    : IRequestHandler<SetAiConsentRequest>
{
    public async Task Handle(SetAiConsentRequest request, CancellationToken cancellationToken)
    {
        var settings = await repository.GetByUserIdAsync() ?? await repository.CreateAsync(UserSettings.CreateDefault());

        settings.SetAiConsent(request.Accepted, DateTime.UtcNow);

        await unitOfWork.SaveChangesAsync();
    }
}
