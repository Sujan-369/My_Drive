# Internship report: संचय

## Framing (keep this honest)

Describe the project as it was: a **self-directed, remote internship project** built in place of on-site attendance, with the teacher's approval. Describe the scenario as "an internal document management system for a small organization". Do not name a company, supervisor or office dates that don't exist. Your repository history, tests and deployment are the evidence.

## Suggested structure

1. **Overview:** problem, users, scope, and your role (Backend and Full-Stack developer).
2. **Plan and process:** how the work was split into releases; use the sprint table below.
3. **Architecture:** the diagrams from `docs/ARCHITECTURE.md`; explain the layering and tenant isolation.
4. **Key engineering problems and solutions:**
   - Tenant isolation with global query filters
   - Inherited sharing and the cross-tenant tests that protect it
   - Serving large files and video without proxying them
   - Performance: finding that an animated background and blur were the real cause of the lag
   - Deploying credential-free with OIDC, and moving from ACR to GHCR on a small budget
5. **Testing and quality:** unit and integration test counts, CI checks and Testcontainers.
6. **Deployment and operations:** pipeline, Key Vault, scale-to-zero, cost control.
7. **Results:** screenshots (home, grid, preview, insights, sign-in), live URL.
8. **Lessons learned and future work:** the roadmap in the README.
9. **Appendix:** API reference screenshot (`/scalar`), the weekly log, a test run.

## Build the sprint table from your real history

```bash
git log --first-parent main --merges --pretty=format:"| %ad | %s |" --date=short
git shortlog -sn
git log --oneline | wc -l
dotnet test --list-tests | grep -c "Sanchay"      # rough test count
```
Group the merged pull requests into releases (for example: foundations, sharing, deployment, rebrand, UI v2, media release) and write one sentence on what each delivered. Use the real dates.

## Evidence checklist
- [ ] Architecture and ER diagrams (rendered from the Mermaid in the docs)
- [ ] Screenshots in light and dark, desktop and phone
- [ ] A green CI run, and the Actions deploy log
- [ ] Azure portal: resource group, Container App, Static Web App, Key Vault
- [ ] The `/scalar` API reference and the `/api/health` response
- [ ] The cost and budget alert screen (shows you managed the credit)

## Likely viva questions
- How is one organization's data kept from another's? (query filters, tests, share checks)
- Why signed URLs and not streaming through the API?
- What happens when a folder is shared and a file inside it is deleted?
- What would you build next, and why was it left out of this release?
- How did you find the performance problem, and what did you change?