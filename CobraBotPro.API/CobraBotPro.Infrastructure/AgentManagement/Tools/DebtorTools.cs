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
          [Description("Nombre del deudor")] string first_Name,
          [Description("Apellido del deudor")] string last_Name,
          [Description("ID del usuario actual")] int user_Id)
    {
        var request = new CreateDebtorRequest
        {
            FirstName = first_Name,
            LastName = last_Name,
            UserId = user_Id
        };

        CommandResponse<CreateDebtorResponse> response =  await mediator.Send(request);
        return response;
    }

    [KernelFunction("list_debtors")]
    [Description("Devuelve la lista de deudores del usuario actual.")]
    public async Task<IEnumerable<GetDebtorsByUserResponse>> List_Debtors(
          [Description("ID del usuario actual")] int user_Id)
    {
        var request = new GetDebtorsByUserRequest
        {
            UserId = user_Id
        };
        var debtors = await mediator.Send(request);
        return debtors;
    }
}
