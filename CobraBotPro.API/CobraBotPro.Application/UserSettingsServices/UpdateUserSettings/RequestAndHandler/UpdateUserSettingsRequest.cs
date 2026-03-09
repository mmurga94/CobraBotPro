using MediatR;

namespace CobraBotPro.Application.UserSettingsServices.UpdateUserSettings.RequestAndHandler;

public class UpdateUserSettingsRequest : IRequest
{
    public required string LocalCurrency { get; init; }
}
