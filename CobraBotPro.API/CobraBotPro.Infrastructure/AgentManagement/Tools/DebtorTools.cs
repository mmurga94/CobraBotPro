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
    [Description("""
    Crea un nuevo deudor.

    Parámetros
    • first_Name  – Nombre del deudor.
    • last_Name   – Apellido del deudor.
    • user_Id     – ID del usuario actual.

    Respuesta (CommandResponse<CreateDebtorResponse>)

    Éxito:
    {
      "isSuccess": true,
      "data": { "debtor_id": 123 },
      "errorMessage": null
    }

    Error:
    {
      "isSuccess": false,
      "data": null,
      "errorMessage": "Ya existe un deudor con ese nombre"
    }

    Ejemplo de uso:
    create_debtor(first_Name:"Ana", last_Name:"Pérez", user_Id:42)
    """)]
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
    [Description("""
    Devuelve la lista de deudores del usuario actual.

    Parámetros
    • user_Id – ID entero del usuario autenticado.

    Respuesta – Array de `GetDebtorsByUserResponse`

    ```json
    [
      {
        "debtor_id": 1,
        "first_name": "Ana",
        "last_name":  "Pérez"
      },
      {
        "debtor_id": 2,
        "first_name": "Luis",
        "last_name":  "García"
      }
    ]
    ```

    • Si el usuario no tiene deudores, la función devuelve `[]` (array vacío).

    Ejemplo de uso:
    list_debtors(user_Id: 42)
    """)]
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
