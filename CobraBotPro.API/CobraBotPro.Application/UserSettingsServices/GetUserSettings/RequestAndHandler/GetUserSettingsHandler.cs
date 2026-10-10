using CobraBotPro.Application.Services;
using CobraBotPro.Application.UserSettingsServices.GetUserSettings.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.UserSettingsServices.GetUserSettings.RequestAndHandler;

public class GetUserSettingsHandler(IUserSettingsRepository repository)
    : IRequestHandler<GetUserSettingsRequest, GetUserSettingsResponse>
{
    public async Task<GetUserSettingsResponse> Handle(GetUserSettingsRequest request, CancellationToken cancellationToken)
    {
        var settings = await repository.GetByUserIdAsync()
            ?? await repository.CreateAsync(UserSettings.CreateDefault());

        return new GetUserSettingsResponse
        {
            LocalCurrency = settings.LocalCurrency.ToString(),
            AiConsentAt = settings.AiConsentAt,
        };
    }
}
