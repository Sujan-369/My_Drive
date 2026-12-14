using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Sanchay.Contracts.Auth;
using Sanchay.Core.Interfaces;

namespace Sanchay.Controllers;

[ApiController]
[Route("api/auth")]
[Authorize]
public sealed class AuthController(
    IAuthService authService,
    ITokenService tokenService,
    ICurrentUserProvider currentUserProvider,
    IUserRepository userRepository
) : ControllerBase
{
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [HttpPost("google")]
    public async Task<ActionResult<AuthResponse>> SignInWithGoogle(
        [FromBody] GoogleSignInRequest request
    )
    {
        var user = await authService.SignInWithGoogleAsync(request.IdToken);
        var token = tokenService.GenerateToken(user);
        return Ok(
            new AuthResponse(
                token,
                user.Id,
                user.OrganizationId,
                user.Email,
                user.DisplayName,
                user.PictureUrl
            )
        );
    }

    [HttpGet("me")]
    public async Task<ActionResult<CurrentUserResponse>> Me()
    {
        var user = await userRepository.GetByIdAsync(currentUserProvider.UserId);
        if (user is null)
            return NotFound();

        return Ok(
            new CurrentUserResponse(
                user.Id,
                user.OrganizationId,
                user.Email,
                user.DisplayName,
                user.PictureUrl
            )
        );
    }

    [HttpPost("me/clear-recent")]
    public async Task<IActionResult> ClearRecentHistory()
    {
        var user = await userRepository.GetByIdAsync(currentUserProvider.UserId);
        if (user is null)
            return NotFound();

        user.ClearRecentHistory();
        await userRepository.SaveChangesAsync();
        return NoContent();
    }
}
