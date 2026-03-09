using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.UserSettingsServices.UpdateUserSettings.RequestAndHandler;

public class UpdateUserSettingsHandler(IUserSettingsRepository repository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateUserSettingsRequest>
{
    public async Task Handle(UpdateUserSettingsRequest request, CancellationToken cancellationToken)
    {
        var settings = await repository.GetByUserIdAsync() ?? await repository.CreateAsync(UserSettings.CreateDefault());

        var currency = Enum.Parse<Currency>(request.LocalCurrency, ignoreCase: true);
        settings.UpdateLocalCurrency(currency);

        await unitOfWork.SaveChangesAsync();
    }
}
