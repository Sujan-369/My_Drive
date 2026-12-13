using Sanchay.Core.Entities;

namespace Sanchay.Core.Interfaces;

public interface ITokenService
{
    string GenerateToken(User user);
}