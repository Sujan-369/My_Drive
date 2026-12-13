using Sanchay.Core.Entities;
using Sanchay.Core.Interfaces;
using Sanchay.Infrastructure.Data;

namespace Sanchay.Infrastructure.Repositories;

public sealed class OrganizationRepository(ApplicationDbContext dbContext) : IOrganizationRepository
{
    public async Task AddAsync(Organization organization)
    {
        dbContext.Organizations.Add(organization);
        await dbContext.SaveChangesAsync();
    }
}