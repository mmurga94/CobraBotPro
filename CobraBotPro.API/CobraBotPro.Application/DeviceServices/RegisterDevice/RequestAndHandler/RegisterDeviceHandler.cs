using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.DeviceServices.RegisterDevice.RequestAndHandler;

public class RegisterDeviceHandler(
    IDeviceTokenRepository deviceTokenRepository,
    ICurrentUserService currentUserService,
    IUnitOfWork unitOfWork)
    : IRequestHandler<RegisterDeviceRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(RegisterDeviceRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Token))
            return CommandResponse.Failure<Unit>("El token del dispositivo es requerido.", ErrorType.BadRequest);

        if (!Enum.TryParse<DevicePlatform>(request.Platform, true, out var platform))
            return CommandResponse.Failure<Unit>("Plataforma no reconocida.", ErrorType.BadRequest);

        var existing = await deviceTokenRepository.GetByTokenAsync(request.Token);

        if (existing is not null && existing.UserId == currentUserService.GetCurrentUserId())
        {
            existing.Refresh(platform, request.HasOwnAlarm);
            await unitOfWork.SaveChangesAsync();
            return CommandResponse.Success(Unit.Value);
        }

        // El mismo dispositivo quedó registrado con otra cuenta: el token pasa al usuario actual.
        if (existing is not null)
            await deviceTokenRepository.DeleteAsync(request.Token);

        await deviceTokenRepository.CreateAsync(DeviceToken.Create(request.Token, platform, request.HasOwnAlarm));
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
