using Sanchay.Core.Entities;

namespace Sanchay.Core.Interfaces;

public interface IOrganizationRepository
{
    Task AddAsync(Organization organization);
}