using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.UpdateExpenseSuperCategory.RequestAndHandler;

public class UpdateExpenseSuperCategoryHandler(IExpenseSuperCategoryRepository superCategoryRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateExpenseSuperCategoryRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateExpenseSuperCategoryRequest request, CancellationToken cancellationToken)
    {
        ExpenseSuperCategory? superCategory = await superCategoryRepository.GetByIdAsync(request.Id);

        if (superCategory is null)
            return CommandResponse.Failure<Unit>("Super categoría no encontrada", ErrorType.NotFound);

        superCategory.Update(request.Name, request.Color, request.Icon);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
