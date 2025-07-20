using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.DebtorAggregate.Enums;
using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.DebtorAggregate;

public class Debtor
{
    private Debtor(string firstName, string lastName, int userId)
    {
        FirstName = firstName;
        LastName = lastName;
        UserId = userId;
    }

    private readonly List<AccountsReceivable> _accountsReceivables = [];

    public int Id { get; private set; }

    public string FirstName { get; private set; }

    public string LastName { get; private set; }

    public int UserId { get; private set; }

    public User User { get; private set; } = null!;

    public IReadOnlyCollection<AccountsReceivable> AccountsReceivables => _accountsReceivables.AsReadOnly();

    public static Result<Debtor, DebtorError> Create(string firstName, string lastName, int userId)
    {
        if (string.IsNullOrEmpty(firstName))
        {
            return Result.Failure<Debtor, DebtorError>(DebtorError.InvalidFirstName);
        }

        if(string.IsNullOrEmpty(lastName))
        {
            return Result.Failure<Debtor, DebtorError>(DebtorError.InvalidLastName);
        }

        return Result.Success<Debtor, DebtorError>(
            new Debtor(firstName, lastName, userId)
            {
                FirstName = firstName,
                LastName = lastName,
                UserId = userId
            }
         );
    }
}
