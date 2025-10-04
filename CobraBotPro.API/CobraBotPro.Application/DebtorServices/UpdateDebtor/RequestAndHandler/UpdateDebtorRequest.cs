using CobraBotPro.Application.Common;
using CobraBotPro.Domain.DebtorAggregate;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.UpdateDebtor.RequestAndHandler;
public class UpdateDebtorRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Phone { get; set; }
}
