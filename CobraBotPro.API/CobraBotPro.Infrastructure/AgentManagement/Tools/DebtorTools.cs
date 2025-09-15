using CobraBotPro.Application.Common;
using CobraBotPro.Application.DebtorServices.CreateDebtor.Models;
using CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.UpdateDebtor.RequestAndHandler;
using MediatR;
using Microsoft.SemanticKernel;
using System.ComponentModel;

namespace CobraBotPro.Infrastructure.AgentManagement.Tools;
public class DebtorTools(IMediator mediator)
{
    [KernelFunction("add_debtor")]
    [Description("Crea un nuevo deudor.")]
    public async Task<CommandResponse<CreateDebtorResponse>> Add_Debtor(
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

    [KernelFunction("update_debtor")]
    [Description("Actualiza los datos de un deudor existente.")]
    public async Task<CommandResponse<Unit>> Update_Debtor(
        [Description("ID del deudor")] int debtorId,
        [Description("Nuevo nombre del deudor")] string newName)
    {
        UpdateDebtorRequest request = new UpdateDebtorRequest { Id = debtorId, Name = newName };

        CommandResponse<Unit> response = await mediator.Send(request);
        return response;
    }
}
