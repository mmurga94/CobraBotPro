using CobraBotPro.Application.Common;
using CobraBotPro.Application.PaymentServices.AddCascadePayment.Models;
using CobraBotPro.Application.PaymentServices.AddCascadePayment.RequestAndHandler;
using CobraBotPro.Application.PaymentServices.AddDirectPayment.Models;
using CobraBotPro.Application.PaymentServices.AddDirectPayment.RequestAndHandler;
using MediatR;
using Microsoft.SemanticKernel;
using System.ComponentModel;

namespace CobraBotPro.Infrastructure.AgentManagement.Tools;

public class PaymentTools(IMediator mediator)
{
    [KernelFunction("add_payment")]
    [Description("Registra un pago que se aplica automáticamente a las deudas más antiguas del deudor.")]
    public async Task<CommandResponse<AddCascadePaymentResponse>> Add_Payment(
        [Description("ID del deudor que realiza el pago")] int debtor_id,
        [Description("Monto total del pago")] decimal total_amount)
    {
        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtor_id,
            TotalAmount = total_amount
        };

        return await mediator.Send(request);
    }

    [KernelFunction("add_direct_payment")]
    [Description("Registra un pago directo a una deuda específica.")]
    public async Task<CommandResponse<AddDirectPaymentResponse>> Add_Direct_Payment(
        [Description("ID del deudor que realiza el pago")] int debtor_id,
        [Description("ID de la cuenta por cobrar específica")] int accounts_receivable_id,
        [Description("Monto del pago")] decimal amount)
    {
        var request = new AddDirectPaymentRequest
        {
            DebtorId = debtor_id,
            AccountsReceivableId = accounts_receivable_id,
            Amount = amount
        };

        return await mediator.Send(request);
    }
}