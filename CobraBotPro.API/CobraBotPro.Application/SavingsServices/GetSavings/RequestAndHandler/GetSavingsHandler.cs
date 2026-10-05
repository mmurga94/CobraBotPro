using System.Globalization;
using CobraBotPro.Application.SavingsServices.Common;
using CobraBotPro.Application.SavingsServices.GetSavings.Models;
using MediatR;

namespace CobraBotPro.Application.SavingsServices.GetSavings.RequestAndHandler;

public class GetSavingsHandler(SavingsBalanceService savingsBalanceService)
    : IRequestHandler<GetSavingsRequest, GetSavingsResponse>
{
    public async Task<GetSavingsResponse> Handle(GetSavingsRequest request, CancellationToken cancellationToken)
    {
        var balance = await savingsBalanceService.GetAsync();
        if (balance is null) return new GetSavingsResponse { IsConfigured = false };

        return new GetSavingsResponse
        {
            IsConfigured = true,
            InitialAmount = balance.InitialAmount,
            StartDate = balance.StartDate.ToDateTime(TimeOnly.MinValue),
            Incomes = balance.Incomes,
            Expenses = balance.Expenses,
            Total = balance.Total,
            ExcludedExpenses = balance.ExcludedExpenses,
            Months = balance.Months.Select(m => new SavingsMonthResponse
            {
                Month = m.Month.ToString("yyyy-MM", CultureInfo.InvariantCulture),
                Incomes = m.Incomes,
                Expenses = m.Expenses,
                Net = m.Net,
            }).ToList(),
        };
    }
}
