using Sanchay.Core.Entities;

namespace Sanchay.Core.Interfaces;

public interface IUserRepository
{
    Task<User?> GetByGoogleSubjectIdAsync(string googleSubjectId);
    Task<User?> GetByEmailAsync(string email);
    Task AddAsync(User user);
    Task SaveChangesAsync();
    Task<User?> GetByIdAsync(Guid id);

}
