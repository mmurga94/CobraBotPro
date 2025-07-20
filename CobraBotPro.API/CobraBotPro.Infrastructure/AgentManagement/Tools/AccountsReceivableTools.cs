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
    [KernelFunction("create_accounts_receivable")]
    [Description("""
        Crea una nueva cuenta por cobrar para un deudor.

        **Parámetros**
        • debtor_id   – Id entero del deudor existente.  
        • amount      – Monto positivo de la deuda en la moneda del sistema.  
        • description – Texto breve que describa la deuda (máx. 80 caracteres).  
        • user_id     – Id del usuario autenticado.

        **Respuesta (CommandResponse<CreateAccountReceivableResponse>)**

        ```json
        {
          "isSuccess": true,
          "data": {
            "account_receivable_id": 999   // Id generado para la nueva deuda
          },
          "errorMessage": null
        }
        ```

        • Si la operación falla, `"isSuccess": false` y `errorMessage` contiene la causa.
        """)]
    public async Task<CommandResponse<CreateAccountReceivableResponse>> Create_Accounts_Receivable(
          [Description("ID del deudor")] int debtorId,
          [Description("Monto de la deuda")] decimal amount,
          [Description("Descripción")] string description,
          [Description("Id del usuario actual")] int userId)
    {
        var request = new CreateAccountsReceivableRequest
        {
            DebtorId = debtorId,
            Amount = amount,
            Description = description,
            UserId = userId
        };

        CommandResponse<CreateAccountReceivableResponse> reponse = await mediator.Send(request);
        return reponse;
    }

    [KernelFunction("list_accounts_by_user")]
    [Description("""
        Devuelve todas las cuentas por cobrar asociadas a un usuario.

        **Respuesta** – Lista de `GetAccountsReceivableByUserResponse`

        ```json
        [
          {
            "account_receivable_id": 1,
            "user_id": 5,
            "debtor_id": 42,
            "description": "Préstamo de emergencia",
            "amount": 100.00,
            "amount_paid": 50.00,
            "created_at": "2025-07-11T14:33:17Z",
            "due_date":    "2025-08-11",
            "paid": false
          },
          …
        ]
        ```
        """)]
    public async Task<IEnumerable<GetAccountsReceivableByUserResponse>> Get_Accounts_Receivable_By_User(
          [Description("ID del usuario")] int userId)
    {
        var request = new GetAccountsReceivableByUserRequest
        {
            UserId = userId
        };
        var accounts = await mediator.Send(request);
        return accounts;
    }

    [KernelFunction("list_accounts_by_debtor")]
    [Description("""
        Devuelve todas las deudas de un deudor específico.

        **Respuesta** – Lista de `GetAccountsReceivableByDebtorResponse`
        (misma estructura que la de usuario, pero filtrada por debtor_id).

        ```json
        [
          {
            "account_receivable_id": 8,
            "user_id": 5,
            "debtor_id": 42,
            "description": "Venta a crédito",
            "amount": 250.00,
            "amount_paid": 0.00,
            "created_at": "2025-05-02T10:12:45Z",
            "due_date":    null,
            "paid": false
          },
          …
        ]
        ```
        """)]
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