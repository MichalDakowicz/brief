# Repository instructions

## Branch naming

Do not name branches with the `codex/` prefix. Use descriptive branch names without that prefix.

## Brief tasks

- Create a new branch before starting a Brief task. When the user sends multiple Brief tasks together, treat them as one unit and use one new branch for the whole batch.
- Deploy all completed code changes for the task or batch immediately after verification so the user can test them. Use the existing release workflow for each affected component (`npm run deploy:web` for web). Do not wait for a separate deployment request. Verify the deployment and share the live URL or installable build. If deployment fails or no release path is configured, report what is blocking it.
- Push the completed branch and open a pull request. Leave it open for the user to review and merge.
