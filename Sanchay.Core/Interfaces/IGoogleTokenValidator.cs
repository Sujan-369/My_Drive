using Sanchay.Core.Models;

namespace Sanchay.Core.Interfaces;

public interface IGoogleTokenValidator
{
    Task<GoogleIdentity?> ValidateAsync(string idToken);
}