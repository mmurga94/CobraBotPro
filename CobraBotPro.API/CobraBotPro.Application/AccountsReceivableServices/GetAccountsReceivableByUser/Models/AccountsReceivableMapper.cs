using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.Models;
using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;

public static class AccountsReceivableMapper
{
    public static GetAccountsReceivableByUserResponse MapToResponseModel(this AccountsReceivable accountsReceivable)
    {
        return new GetAccountsReceivableByUserResponse
        {
            Id = accountsReceivable.Id,
            UserId = accountsReceivable.UserId,
            DebtorId = accountsReceivable.DebtorId,
            DebtorName = accountsReceivable.Debtor.Name,
            Description = accountsReceivable.Description,
            Amount = accountsReceivable.Amount,
            AmountPaid = accountsReceivable.AmountPaid,
            Balance = accountsReceivable.GetBalance(),
            CreatedAt = accountsReceivable.CreatedAt,
            DueDate = accountsReceivable.DueDate,
            Paid = accountsReceivable.Paid
        };
    }

    public static GetAccountsReceivableByDebtorResponse MapToDebtorResponseModel(this AccountsReceivable accountsReceivable)
    {
        return new GetAccountsReceivableByDebtorResponse
        {
            Id = accountsReceivable.Id,
            UserId = accountsReceivable.UserId,
            DebtorId = accountsReceivable.DebtorId,
            DebtorName = accountsReceivable.Debtor.Name,
            Description = accountsReceivable.Description,
            Amount = accountsReceivable.Amount,
            AmountPaid = accountsReceivable.AmountPaid,
            Balance = accountsReceivable.GetBalance(),
            CreatedAt = accountsReceivable.CreatedAt,
            DueDate = accountsReceivable.DueDate,
            Paid = accountsReceivable.Paid
        };
    }
}