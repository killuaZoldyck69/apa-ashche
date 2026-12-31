---
trigger: model_decision
description: "Load before finishing any code implementation, bugfix, or refactor across shared, server, or client packages."
---

# Mandatory Verification Gate

Before declaring any code change, bugfix, or refactor complete:

1. **Ordered Checks**:
   - Run `npm run lint:tailwind` (zero `tailwindcss(suggestCanonicalClasses)` warnings; also runs as part of `npm run typecheck`).
   - Run `npm run typecheck` (or `npm.cmd run typecheck` in Windows PowerShell).
   - Run `npm run build` (or `npm.cmd run build` in Windows PowerShell).
   - Run unit tests whenever test scripts exist for the modified package.
2. **Retry Cap**: Cap automated fix loops at **3 attempts**. If a check still fails after 3 attempts, stop immediately and escalate with the exact command, stack trace, and suspected root cause.
3. **Evidence Only**: Never claim a command passed unless it was executed in the current turn with exit code `0`.
4. **Required 3-Part Completion Report**:
   - **Files Changed**: List every created/edited file with a one-line summary.
   - **Verified Commands + Exit Status**: Exact commands executed and their exit codes.
   - **Explicit Assumptions & Remaining Edge Cases**: State anything deferred, mocked, or needing human verification.
