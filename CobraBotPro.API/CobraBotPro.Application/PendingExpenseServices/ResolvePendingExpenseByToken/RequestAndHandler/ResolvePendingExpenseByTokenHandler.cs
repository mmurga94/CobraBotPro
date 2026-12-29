using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.PendingExpenseServices.ConfirmPendingExpense.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.DiscardPendingExpense.RequestAndHandler;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.ResolvePendingExpenseByToken.RequestAndHandler;

public class ResolvePendingExpenseByTokenHandler(
    IPendingExpenseTokenService tokenService,
    ICurrentUserService currentUserService,
    IMediator mediator)
    : IRequestHandler<ResolvePendingExpenseByTokenRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(ResolvePendingExpenseByTokenRequest request, CancellationToken cancellationToken)
    {
        if (tokenService.Validate(request.Token) is not { } token)
            return CommandResponse.Failure<Unit>("La notificación no es válida.", ErrorType.BadRequest);

        using (currentUserService.BeginUserScope(token.UserId))
        {
            return request.Discard
                ? await mediator.Send(new DiscardPendingExpenseRequest { PendingExpenseId = token.PendingExpenseId }, cancellationToken)
                : await mediator.Send(new ConfirmPendingExpenseRequest { PendingExpenseId = token.PendingExpenseId }, cancellationToken);
        }
    }
}
