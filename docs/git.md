# Git Integration

GibTerm includes a local Git source-control panel in the sidebar. It operates on the Git repository containing the active terminal's working directory, using the system `git` binary through the Rust backend.

## Using the panel

Open the sidebar and select the **Git** tab, or press `Mod+Shift+G` / run **Show Source Control** from the command palette. The panel refreshes every 5 seconds while visible and the document is active.

- **Status**: shows branch, upstream, ahead/behind counts, and staged/unstaged changes.
- **Files**: click a file to view its diff. Use `+` to stage, `-` to unstage, and the undo icon to discard unstaged changes.
- **Commit**: write a message and press **Commit** (or `Mod+Enter` in the message box) when staged changes exist.
- **Branches**: click the branch name to switch local branches.
- **Sync**: fetch, fast-forward-only pull, and push from the branch toolbar.
- **History**: browse recent commits and click one to view its diff.
- **Activity**: monitor actions run from GibTerm with a live running indicator, timestamp, branch, target detail, and success/failure output. The log is kept in memory for the current session and repository.

## Safety behavior

- Discarding tracked changes runs `git restore --worktree -- <path>`.
- Discarding an untracked file runs `git clean -f -d -- <path>`, permanently deleting it.
- Pull only fast-forwards; it fails if a merge or rebase is required.
- Stage, discard, commit, pull, and push are disabled while another Git action is running.
- Paths stay inside the selected repository and are resolved through the shared workspace authorization checks.

## Architecture

- Rust commands and Git operations live in `src-tauri/src/modules/git/` and are registered in `src-tauri/src/lib.rs`.
- `src/lib/@services/git.ts` defines the typed Tauri wrapper.
- `src/lib/stores/git.svelte.ts` owns cwd tracking, polling, mutations, activity log, branch/history state, and diff modal state.
- `src/lib/components/git-panel.svelte` renders the sidebar UI; `git-diff-dialog.svelte` renders file and commit diffs.

## Not included

Merge conflict resolution, rebase, merge commits, stash management, amending, and partial line/hunk staging are not implemented. Commit signing uses the user's existing Git configuration.
