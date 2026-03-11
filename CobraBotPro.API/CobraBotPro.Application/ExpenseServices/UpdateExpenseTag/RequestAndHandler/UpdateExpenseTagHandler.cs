using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.UpdateExpenseTag.RequestAndHandler;

public class UpdateExpenseTagHandler(IExpenseTagRepository tagRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateExpenseTagRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateExpenseTagRequest request, CancellationToken cancellationToken)
    {
        ExpenseTag? tag = await tagRepository.GetByIdAsync(request.Id);

        if (tag is null)
            return CommandResponse.Failure<Unit>("Tag no encontrado", ErrorType.NotFound);

        tag.Update(request.Name, request.Color);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
