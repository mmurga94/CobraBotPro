using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SavingsServices.SetInitialSavings.RequestAndHandler;

public class SetInitialSavingsHandler(IUserSettingsRepository repository, IUnitOfWork unitOfWork)
    : IRequestHandler<SetInitialSavingsRequest>
{
    public async Task Handle(SetInitialSavingsRequest request, CancellationToken cancellationToken)
    {
        var settings = await repository.GetByUserIdAsync() ?? await repository.CreateAsync(UserSettings.CreateDefault());

        settings.SetInitialSavings(request.Amount, request.StartDate);

        await unitOfWork.SaveChangesAsync();
    }
}
