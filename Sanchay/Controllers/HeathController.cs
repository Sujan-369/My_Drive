using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sanchay.Infrastructure.Data;

namespace Sanchay.Controllers;

[ApiController]
[Route("api/health")]
public sealed class HealthController(ApplicationDbContext db) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        var databaseUp = await db.Database.CanConnectAsync(cancellationToken);
        return databaseUp
            ? Ok(new { status = "ok", database = "up" })
            : StatusCode(StatusCodes.Status503ServiceUnavailable, new { status = "degraded", database = "down" });
    }
}