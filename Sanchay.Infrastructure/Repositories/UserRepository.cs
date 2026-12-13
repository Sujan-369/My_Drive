using Microsoft.EntityFrameworkCore;
using Sanchay.Core.Entities;
using Sanchay.Core.Interfaces;
using Sanchay.Infrastructure.Data;

namespace Sanchay.Infrastructure.Repositories;

public sealed class UserRepository(ApplicationDbContext dbContext) : IUserRepository
{
    public async Task<User?> GetByGoogleSubjectIdAsync(string googleSubjectId) =>
        await dbContext
            .Users.IgnoreQueryFilters() // no org context exists yet — we're looking a user UP, not scoping within one
            .FirstOrDefaultAsync(u => u.GoogleSubjectId == googleSubjectId);

    public async Task AddAsync(User user)
    {
        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync();
    }

    public async Task<User?> GetByEmailAsync(string email) =>
        await dbContext.Users.IgnoreQueryFilters().FirstOrDefaultAsync(u => u.Email == email);

    public async Task SaveChangesAsync() => await dbContext.SaveChangesAsync();
    public async Task<User?> GetByIdAsync(Guid id) => await dbContext.Users.FirstOrDefaultAsync(u => u.Id == id);

}
