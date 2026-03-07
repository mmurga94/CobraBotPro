using CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.Model;
using CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.Models;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.UpdateAccountsReceivable.RequestAndHandler;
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

    [KernelFunction("update_accounts_receivable")]
    [Description("Modifica una cuenta por cobrar existente. Puede actualizar la descripción, el monto y/o la fecha de vencimiento.")]
    public async Task<CommandResponse<Unit>> Update_AccountsReceivable(
        [Description("ID de la cuenta por cobrar a modificar")] int accountsReceivableId,
        [Description("Nueva descripción de la deuda")] string description,
        [Description("Nuevo monto de la deuda")] decimal amount,
        [Description("Nueva fecha de vencimiento en formato yyyy-MM-dd. Enviar null si no tiene fecha de vencimiento.")] string? dueDate)
    {
        DateOnly? dueDateParsed = dueDate is not null ? DateOnly.Parse(dueDate) : null;
        UpdateAccountsReceivableRequest request = new UpdateAccountsReceivableRequest
        {
            Id = accountsReceivableId,
            Description = description,
            Amount = amount,
            DueDate = dueDateParsed
        };
        return await mediator.Send(request);
    }
}