using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.Models;

internal static class Mapper
{
    internal static GetPendingExpenseEmailResponse ToResponse(this PendingExpenseEmail email)
        => new()
        {
            From = email.From,
            Subject = email.Subject,
            ReceivedAt = email.ReceivedAt,
            Html = email.Html,
            Text = email.Text,
        };
}
