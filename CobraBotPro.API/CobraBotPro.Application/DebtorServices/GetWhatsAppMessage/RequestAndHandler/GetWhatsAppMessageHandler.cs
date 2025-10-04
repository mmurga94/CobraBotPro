using CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.Models;
using CobraBotPro.Domain.AccountsReceivableManagement.Params;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.RequestAndHandler;

public class GetWhatsAppMessageHandler(
    IDebtorRepository debtorRepository,
    IAccountsReceivableRepository accountsReceivableRepository)
    : IRequestHandler<GetWhatsAppMessageRequest, GetWhatsAppMessageResponse>
{
    public async Task<GetWhatsAppMessageResponse> Handle(
        GetWhatsAppMessageRequest request,
        CancellationToken cancellationToken)
    {
        Debtor? debtor = await debtorRepository.GetDebtorByIdAync(request.DebtorId);

        if (debtor is null || string.IsNullOrEmpty(debtor.Phone))
        {
            throw new InvalidOperationException("Debtor not found or phone number is missing");
        }

        GetByDebtorIdParams parameters = new()
        {
            DebtorId = request.DebtorId,
            DueDate = request.DueDate,
            IsPaid = false
        };

        IEnumerable<AccountsReceivable> accounts =
            await accountsReceivableRepository.GetAccountsReceivableByDebtorIdAsync(parameters);

        string message = BuildMessage(debtor.Name, accounts, request.DueDate);
        string whatsappUrl = $"https://wa.me/{debtor.Phone}?text={Uri.EscapeDataString(message)}";

        return new GetWhatsAppMessageResponse
        {
            Phone = debtor.Phone,
            Message = message,
            WhatsAppUrl = whatsappUrl
        };
    }

    private static string BuildMessage(string debtorName, IEnumerable<AccountsReceivable> accounts, DateOnly? dueDate)
    {
        var accountsList = accounts.ToList();
        int accountCount = accountsList.Count;
        decimal totalDebt = accountsList.Sum(a => a.GetBalance());
        string accountText = accountCount == 1 ? "cuenta" : "cuentas";

        var messageBuilder = new System.Text.StringBuilder();
        messageBuilder.AppendLine($"Hola {debtorName},");
        messageBuilder.AppendLine();

        if (dueDate.HasValue)
        {
            string formattedDate = dueDate.Value.ToString("dd/MM/yyyy");
            messageBuilder.AppendLine($"Tienes {accountCount} {accountText} con vencimiento {formattedDate} pendiente(s):");
        }
        else
        {
            messageBuilder.AppendLine($"Tienes {accountCount} {accountText} pendiente(s):");
        }

        messageBuilder.AppendLine();
        messageBuilder.AppendLine("Detalle:");

        foreach (var account in accountsList)
        {
            if(!account.Paid)
            {
                messageBuilder.AppendLine($"• {account.Description} - Saldo: S/ {account.GetBalance():F2}");
            }
        }

        messageBuilder.AppendLine();
        messageBuilder.AppendLine($"Total: S/ {totalDebt:F2}.");
        messageBuilder.AppendLine();
        messageBuilder.Append("Este mensaje fue enviado con CobraBotPro App.");

        return messageBuilder.ToString();
    }
}
