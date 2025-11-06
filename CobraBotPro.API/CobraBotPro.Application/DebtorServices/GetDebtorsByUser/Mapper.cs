using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using CobraBotPro.Domain.DebtorAggregate;

namespace CobraBotPro.Application.DebtorServices.GetDebtorsByUser;

internal static class Mapper
{
    internal static GetDebtorsByUserResponse MapToResponseModel(this Debtor response, decimal? filteredTotalDebt = null)
    {
        return new GetDebtorsByUserResponse
        {
            Id = response.Id,
            Name = response.Name,
            Phone = response.Phone,
            TotalDebt = filteredTotalDebt ?? response.TotalDebt,
        };
    }
}
