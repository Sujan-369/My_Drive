using Sanchay.Core.Entities;

namespace Sanchay.Core.Interfaces;

public interface IAuthService
{
    Task<User> SignInWithGoogleAsync(string googleIdToken);
}