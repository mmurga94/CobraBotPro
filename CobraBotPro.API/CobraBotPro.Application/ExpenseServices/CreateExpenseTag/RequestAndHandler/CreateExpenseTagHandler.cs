using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseTag.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpenseTag.RequestAndHandler;

public class CreateExpenseTagHandler(IExpenseTagRepository tagRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateExpenseTagRequest, CommandResponse<CreateExpenseTagResponse>>
{
    public async Task<CommandResponse<CreateExpenseTagResponse>> Handle(CreateExpenseTagRequest request, CancellationToken cancellationToken)
    {
        ExpenseTag tag = ExpenseTag.Create(request.Name, request.Color);
        ExpenseTag created = await tagRepository.CreateAsync(tag);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateExpenseTagResponse { TagId = created.Id });
    }
}
