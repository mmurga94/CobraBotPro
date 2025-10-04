using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.DebtorAggregate.Enums;
using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.DebtorAggregate;

public class Debtor : IHasUserId
{
    private Debtor(string name, string? phone)
    {
        Name = name;
        Phone = phone;
    }

    private readonly List<AccountsReceivable> _accountsReceivables = [];

    public int Id { get; private set; }

    public string Name { get; private set; }

    public string? Phone { get; private set; }

    public Guid UserId { get; set; }

    public IReadOnlyCollection<AccountsReceivable> AccountsReceivables => _accountsReceivables.AsReadOnly();

    public static Result<Debtor, DebtorError> Create(string name, string? phone)
    {
        if (string.IsNullOrEmpty(name))
        {
            return Result.Failure<Debtor, DebtorError>(DebtorError.InvalidName);
        }

        return Result.Success<Debtor, DebtorError>(new Debtor(name, phone));
    }

    public Result<bool, DebtorError> Update(string name, string? phone)
    {
        if (string.IsNullOrEmpty(name))
        {
            return Result.Failure<bool, DebtorError>(DebtorError.InvalidName);
        }

        Name = name;
        Phone = phone;

        return Result.Success<bool, DebtorError>(true);
    }

    public decimal TotalDebt => _accountsReceivables.Sum(ar => ar.GetBalance());
}