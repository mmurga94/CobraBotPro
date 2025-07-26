using CobraBotPro.Application.Common;
using CobraBotPro.Application.DebtorServices.CreateDebtor.Models;
using CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;
using MediatR;
using Microsoft.SemanticKernel;
using System.ComponentModel;

namespace CobraBotPro.Infrastructure.AgentManagement.Tools;
public class DebtorTools(IMediator mediator)
{
    [KernelFunction("create_debtor")]
    [Description("Crea un nuevo deudor.")]
    public async Task<CommandResponse<CreateDebtorResponse>> Create_Debtor(
          [Description("Nombre del deudor")] string name)
    {
        var request = new CreateDebtorRequest
        {
            Name = name
        };

        CommandResponse<CreateDebtorResponse> response =  await mediator.Send(request);
        return response;
    }

    [KernelFunction("list_debtors")]
    [Description("Devuelve la lista de deudores del usuario actual.")]
    public async Task<IEnumerable<GetDebtorsByUserResponse>> List_Debtors()
    {
        var request = new GetDebtorsByUserRequest();
        var debtors = await mediator.Send(request);
        return debtors;
    }
}
