using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.RequestAndHandler;

public class GetPendingExpenseEmailHandler(IPendingExpenseRepository pendingExpenseRepository)
    : IRequestHandler<GetPendingExpenseEmailRequest, CommandResponse<GetPendingExpenseEmailResponse>>
{
    public async Task<CommandResponse<GetPendingExpenseEmailResponse>> Handle(
        GetPendingExpenseEmailRequest request, CancellationToken cancellationToken)
    {
        var email = await pendingExpenseRepository.GetEmailAsync(request.PendingExpenseId);

        return email is null
            ? CommandResponse.Failure<GetPendingExpenseEmailResponse>("El correo de este consumo no está guardado.", ErrorType.NotFound)
            : CommandResponse.Success(email.ToResponse());
    }
}
