using CobraBotPro.Application.Common;
using CobraBotPro.Application.PaymentServices.AddCascadePayment.Models;
using CobraBotPro.Application.PaymentServices.AddCascadePayment.RequestAndHandler;
using CobraBotPro.Application.PaymentServices.AddDirectPayment.Models;
using CobraBotPro.Application.PaymentServices.AddDirectPayment.RequestAndHandler;
using CobraBotPro.Application.PaymentServices.GetPaymentApplicationsByPayment.Models;
using CobraBotPro.Application.PaymentServices.GetPaymentApplicationsByPayment.RequestAndHandler;
using CobraBotPro.Application.PaymentServices.GetPaymentsByDebtor.Models;
using CobraBotPro.Application.PaymentServices.GetPaymentsByDebtor.RequestAndHandler;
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
        [Description("Monto total del pago")] decimal total_amount,
        [Description("Nota o descripción del pago (ej: efectivo, Yape, transferencia). Opcional.")] string? description = null)
    {
        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtor_id,
            TotalAmount = total_amount,
            Description = description
        };

        return await mediator.Send(request);
    }

    [KernelFunction("add_direct_payment")]
    [Description("Registra un pago directo a una deuda específica.")]
    public async Task<CommandResponse<AddDirectPaymentResponse>> Add_Direct_Payment(
        [Description("ID del deudor que realiza el pago")] int debtor_id,
        [Description("ID de la cuenta por cobrar específica")] int accounts_receivable_id,
        [Description("Monto del pago")] decimal amount,
        [Description("Nota o descripción del pago (ej: efectivo, Yape, transferencia). Opcional.")] string? description = null)
    {
        var request = new AddDirectPaymentRequest
        {
            DebtorId = debtor_id,
            AccountsReceivableId = accounts_receivable_id,
            Amount = amount,
            Description = description
        };

        return await mediator.Send(request);
    }

    [KernelFunction("get_payments_by_debtor")]
    [Description("Obtiene todos los pagos realizados por un deudor específico.")]
    public async Task<GetPaymentsByDebtorResponse> Get_Payments_By_Debtor(
        [Description("ID del deudor para obtener sus pagos")] int debtor_id)
    {
        var request = new GetPaymentsByDebtorRequest
        {
            DebtorId = debtor_id
        };
        return await mediator.Send(request);
    }

    [KernelFunction("get_payment_details")]
    [Description("Obtiene los detalles de un pago específico, incluyendo las aplicaciones a cuentas por cobrar.")]
    public async Task<GetPaymentApplicationsByPaymentResponse> Get_Payment_Details(
        [Description("ID del pago para obtener sus aplicaciones")] int payment_id)
    {
        var request = new GetPaymentApplicationsByPaymentRequest
        {
            PaymentId = payment_id
        };
        return await mediator.Send(request);
    }
}