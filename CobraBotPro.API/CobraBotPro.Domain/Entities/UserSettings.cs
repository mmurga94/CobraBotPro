using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

public class UserSettings : IHasUserId
{
    private UserSettings() { }

    public int Id { get; private set; }
    public Guid UserId { get; set; }
    public Currency LocalCurrency { get; private set; } = Currency.PEN;

    public static UserSettings CreateDefault() => new();

    public void UpdateLocalCurrency(Currency currency) => LocalCurrency = currency;
}
