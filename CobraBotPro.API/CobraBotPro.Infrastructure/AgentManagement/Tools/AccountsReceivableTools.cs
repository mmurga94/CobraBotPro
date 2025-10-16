using CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.Model;
using CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.Models;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.RequestAndHandler;
using CobraBotPro.Application.Common;
using MediatR;
using Microsoft.SemanticKernel;
using System.ComponentModel;

namespace CobraBotPro.Infrastructure.AgentManagement.Tools;
public class AccountsReceivableTools(IMediator mediator)
{
    [KernelFunction("add_accounts_receivable")]
    [Description("Registra una nueva cuenta por cobrar para un deudor.")]
    public async Task<CommandResponse<CreateAccountReceivableResponse>> Add_Accounts_Receivable(
          [Description("ID del deudor")] int debtorId,
          [Description("Monto de la deuda")] decimal amount,
          [Description("Descripción")] string description,
          [Description("Ultimo dia de pago")]DateTime? dueDate = null)
    {
        var request = new CreateAccountsReceivableRequest
        {
            DebtorId = debtorId,
            Amount = amount,
            Description = description,
            DueDate = dueDate.HasValue ? DateOnly.FromDateTime(dueDate.Value) : null
        };

        CommandResponse<CreateAccountReceivableResponse> reponse = await mediator.Send(request);
        return reponse;
    }

    [KernelFunction("list_accounts_by_user")]
    [Description("Devuelve todas las cuentas por cobrar asociadas al usuario actual.")]
    public async Task<IEnumerable<GetAccountsReceivableByUserResponse>> Get_Accounts_Receivable_By_User()
    {
        var request = new GetAccountsReceivableByUserRequest();
        var accounts = await mediator.Send(request);
        return accounts;
    }

    [KernelFunction("list_accounts_by_debtor")]
    [Description("Devuelve todas las deudas de un deudor específico.")]
    public async Task<IEnumerable<GetAccountsReceivableByDebtorResponse>> Get_Accounts_Receivable_By_Debtor(
          [Description("ID del deudor")] int debtorId)
    {
        var request = new GetAccountsReceivableByDebtorRequest
        {
            DebtorId = debtorId
        };
        var accounts = await mediator.Send(request);
        return accounts;
    }
}