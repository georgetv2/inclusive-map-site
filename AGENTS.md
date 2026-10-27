# AGENTS.md

## Project Workflow

This is a live PHP/cPanel website accessed through SFTP.

The primary goal is to make requested changes efficiently while minimizing unnecessary file scanning, analysis, and modifications.

### 1. Inspect Only What Is Necessary

- Do NOT scan the entire website for every task.
- Do NOT recursively inspect every directory unless explicitly requested.
- First identify the files most likely related to the user's request.
- Inspect only those files and their directly relevant dependencies.
- If the requested change can be completed by modifying one file, do not inspect unrelated files.

### 2. Make Minimal Changes

- Modify only the files necessary to complete the requested task.
- Do not refactor, reorganize, rename, or rewrite unrelated code.
- Preserve the existing architecture and coding style.
- Do not replace working code with a different implementation unless necessary.
- Do not make "improvements" that were not requested.

### 3. Avoid Unnecessary Directories

Unless specifically relevant to the task, do not inspect:

- cache/
- tmp/
- logs/
- backup/
- backups/
- uploads/
- media/
- vendor/
- node_modules/
- generated/
- compiled/
- session/
- .git/

Do not download or analyze large directories unnecessarily.

### 4. Before Editing

Before making changes:

1. Identify the smallest set of files required.
2. Read only the relevant portions of those files.
3. Determine how the requested functionality currently works.
4. Make the smallest safe change.

Do not spend time performing a complete project audit unless the user explicitly requests one.

### 5. PHP

When modifying PHP:

- Preserve existing PHP version compatibility.
- Preserve existing database/query patterns unless they are directly related to the requested fix.
- Do not introduce frameworks or dependencies unless explicitly requested.
- Do not change configuration files unnecessarily.
- After modifying PHP files, perform a PHP syntax check when practical.

### 6. HTML / CSS / JavaScript

- Preserve the existing frontend structure.
- Modify only the CSS/HTML/JS necessary for the requested change.
- Do not redesign unrelated components.
- Do not replace existing libraries or frameworks unless explicitly requested.

### 7. Dependencies

Do NOT:

- install packages
- update packages
- run migrations
- change server configuration
- modify PHP extensions
- modify cPanel settings
- modify DNS
- modify `.htaccess`

unless the user explicitly requests it or it is strictly necessary for the task.

### 8. SFTP / Live Website Safety

Because this is a live website:

- Be conservative with changes.
- Do not delete files unless explicitly requested.
- Do not overwrite unrelated files.
- Do not change permissions unless necessary.
- Do not modify production configuration unless required.
- Before destructive operations, stop and ask for confirmation.

### 9. Verification

After making changes:

- Verify that the edited files contain the intended changes.
- Check PHP syntax for modified PHP files when practical.
- Check for obvious syntax errors in modified JavaScript/CSS/HTML.
- Do not perform a full-site audit unless requested.

### 10. Efficient Context Usage

Prioritize efficiency.

For website work, consult the relevant sections of `docs/TRD.md` for technical
constraints, `docs/APP_FLOW.md` for user journeys, `docs/IMPLEMENTATION_PLAN.md`
for priorities and deferred work, and `docs/TESTING.md` for verification.
Read only what the task needs; do not automatically read all four documents.
Treat them as project context, verify current behavior in code, and follow newer
user instructions when documentation is stale or conflicts with the request.

Do not repeatedly reread the same files when their contents have already been established.

Do not inspect files merely because they exist.

Do not generate large explanations of unrelated code.

Focus on:

1. Finding the relevant files.
2. Understanding the relevant code.
3. Making the smallest safe change.
4. Verifying the change.
5. Reporting the result.

### 11. User Instructions Have Priority

Follow the user's specific task.

If the user says "change X", do not independently change Y or Z.

If additional changes appear necessary, explain why before making substantial unrelated changes.

### 12. Final Response

After completing a task, give a concise summary:

- Files changed
- What was changed
- Verification performed
- Any remaining issue or required user action

Do not provide a long explanation unless requested.

### Design preference

- Text on blue buttons must always be white, including active blue tabs.
