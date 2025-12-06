using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.UpdateAccountsReceivable.RequestAndHandler;

public class UpdateAccountsReceivableRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateOnly? DueDate { get; set; }
}
