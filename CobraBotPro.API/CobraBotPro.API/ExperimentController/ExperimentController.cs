using CobraBotPro.API.ExperimentController.Dtos;
using CobraBotPro.Application.ExperimentServices.GetOnboardingExperimentResults.Models;
using CobraBotPro.Application.ExperimentServices.GetOnboardingExperimentResults.RequestAndHandler;
using CobraBotPro.Application.ExperimentServices.RecordOnboardingConversion.RequestAndHandler;
using CobraBotPro.Application.ExperimentServices.RecordOnboardingView.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CobraBotPro.API.ExperimentController;

// A/B test del onboarding mobile (Cerdito). Los eventos viewed/converted llegan desde el
// onboarding ANTES del login, así que son públicos (sin sesión) y rate-limited por IP.
// El cliente garantiza idempotencia (no reporta dos veces) con flags en AsyncStorage.
[Route("api/experiments/onboarding")]
[ApiController]
public class ExperimentController(IMediator mediator) : ControllerBase
{
    [AllowAnonymous]
    [EnableRateLimiting("demo-extract")]
    [HttpPost("viewed")]
    public async Task<IActionResult> RecordView([FromBody] OnboardingExperimentEventDto dto)
    {
        await mediator.Send(new RecordOnboardingViewRequest { Variant = dto.Variant });
        return NoContent();
    }

    [AllowAnonymous]
    [EnableRateLimiting("demo-extract")]
    [HttpPost("converted")]
    public async Task<IActionResult> RecordConversion([FromBody] OnboardingExperimentEventDto dto)
    {
        await mediator.Send(new RecordOnboardingConversionRequest { Variant = dto.Variant });
        return NoContent();
    }

    // Solo autenticado: para revisar los resultados del experimento.
    [Authorize]
    [HttpGet("results")]
    public async Task<OnboardingExperimentResultsResponse> GetResults()
    {
        return await mediator.Send(new GetOnboardingExperimentResultsRequest());
    }
}
