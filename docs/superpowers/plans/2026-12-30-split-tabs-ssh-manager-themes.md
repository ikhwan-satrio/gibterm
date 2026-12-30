# Split Tabs, SSH Manager, and Theme Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Do not commit implementation changes unless the user explicitly asks.

**Goal:** Add two-pane tab splitting, a persistent SSH connection manager with `~/.ssh/config` import, UI polish, and eight new color themes.

**Architecture:** Tabs own one or two terminal panes; terminal controllers register by pane ID. SSH hosts and recent connections persist in a dedicated store backed by Tauri Store, with a read-only Rust parser for `~/.ssh/config`. Themes remain a static registry consumed by the existing CSS-variable and xterm theme pipeline.

**Tech Stack:** Svelte 5 runes, SvelteKit, Tailwind CSS v4, Tauri v2, Rust/serde, TypeScript, xterm.js.

**Spec:** docs/superpowers/specs/2026-12-30-split-tabs-ssh-manager-themes-design.md

## Global Constraints

- Svelte runes mode only; preserve existing settings, command palette, search, visual mode, editor tabs, image preview, and splash behavior.
- Splits are capped at two panes per tab; editor tabs remain single-pane.
- SSH import is read-only from `$HOME/.ssh/config`; never store passwords, passphrases, or key contents.
- No new frontend or Rust dependencies.
- Keep theme IDs stable and retain existing IDs.
- Do not commit implementation changes unless the user explicitly asks.
- Verification commands: `bun run check`, `bun run build`, `cargo test --manifest-path src-tauri/Cargo.toml`.

## Review Focus

- Clicking an inactive pane must activate and focus it without delivering stale keystrokes to the previously active pane.
- Closing one pane or the last pane while a PTY is running must dispose the terminal cleanly and leave a valid active pane/tab.
- Removing one of two panes must not respawn the remaining terminal; changing split orientation must preserve both panes.
- Malformed SSH input and `~/.ssh/config` edge cases (comments, `Match`, wildcards, missing file, duplicate import) must not crash or overwrite saved hosts.
- Invalid persisted theme IDs must fall back safely, and theme changes must update CSS variables and xterm instances live.

---

### Task 1: Rust SSH config reader and parser

**Files:**

- Create: `src-tauri/src/modules/ssh_config.rs`
- Modify: `src-tauri/src/modules/mod.rs`
- Modify: `src-tauri/src/lib.rs`

**Interfaces:**

- Produces: `#[tauri::command] pub fn ssh_config_list() -> Result<Vec<SshConfigHost>, String>`
- Produces struct `SshConfigHost { alias: String, host_name: String, user: Option<String>, port: Option<u16>, identity_file: Option<String> }` (`Serialize`)
- Internal testable function `parse_ssh_config(content: &str) -> Vec<SshConfigHost>`

- [ ] **Step 1: Write failing Rust parser tests** in `ssh_config.rs`: parses `Host dev` with HostName/User/Port/IdentityFile, ignores comments and blank lines, skips wildcard hosts and `Match` blocks, handles case-insensitive directives and multiple exact aliases, returns empty on missing file path.
- [ ] **Step 2: Run `cargo test --manifest-path src-tauri/Cargo.toml ssh_config`** and confirm failure because module does not exist.
- [ ] **Step 3: Implement parser and command** reading `dirs::home_dir().join(".ssh/config")`; return empty vec if file is missing; register `ssh_config_list` in `lib.rs` `generate_handler![]`.
- [ ] **Step 4: Re-run focused tests and `cargo check --manifest-path src-tauri/Cargo.toml`**; expect pass.

### Task 2: Rework tabs into tab-owned panes

**Files:**

- Modify: `src/lib/stores/tabs.svelte.ts`
- Modify: `src/lib/stores/terminal-registry.ts` (if naming changes)
- Modify: `src/lib/components/shell-terminal.svelte`
- Modify: `src/lib/components/titlebar.svelte`
- Modify: `src/lib/components/file-tree-node.svelte`
- Modify: `src/routes/+page.svelte`

**Interfaces:**

- `Pane { id, title, cwd, kind?: PaneKind, command?, closeOnExit? }`
- `Tab { id, panes: Pane[], activePaneId, layout: 'single' | 'row' | 'column' }`
- `TabStore`: `activeTab`, `activePane`, `addTab`, `addEditorTab`, `closeTab`, `setActive`, `closeActiveTab`, `activateRelative`, `setActivePane`, `splitActive(direction: 'row' | 'column')`, `closePane(paneId)`, `focusRelativePane(delta)`, `updatePaneCwd(paneId, cwd)`.
- `ShellTerminal` receives `paneId`, `cwd`, `command`, `active`, `onCwdChange`; registry key is pane ID.

- [ ] **Step 1: Refactor `tabs.svelte.ts`** to the two-pane model. Ensure `splitActive` creates a new local terminal pane from active pane cwd (not kind/command), changes layout when two panes exist, and rejects editor tabs. `closePane` removes pane, selects neighbor, or closes tab if last pane. `closeTab` cleans all panes. Preserve tab IDs/titles for active pane.
- [ ] **Step 2: Update terminal plumbing** in `shell-terminal.svelte` and registry: register/cleanup by `paneId`, update cwd via `updatePaneCwd`, close pane on `closeOnExit` exit.
- [ ] **Step 3: Update page rendering** in `+page.svelte`: render tabs, inner panes with flex layout based on `tab.layout`, active pane class/border, pointer/focus activation via `setActivePane`, focus active terminal, and cwd effect driven only by active local terminal pane. Update editor launch path.
- [ ] **Step 4: Update titlebar and commands**: show active pane kind/title, add split-right/split-down and close-pane controls (disabled on editor tabs), command palette entries, and hotkeys for split/close/focus-next.
- [ ] **Step 5: Run `bun run check` and `bun run build`**; fix all errors/warnings.

### Task 3: SSH store and manager

**Files:**

- Create: `src/lib/stores/ssh.svelte.ts`
- Create: `src/lib/ssh-config.ts` (shared connection/host types and destination builder)
- Modify: `src/lib/components/ssh-dialog.svelte` (becomes manager UI)
- Modify: `src/routes/+page.svelte`
- Modify: `src/lib/components/command-palette.svelte` only if needed for commands

**Interfaces:**

- `SshConnection { host: string; user?: string; port: number; identityFile?: string; name?: string }`
- `SavedHost extends SshConnection { id: string; favorite: boolean; createdAt: number; lastUsedAt?: number }`
- `RecentConnection extends SshConnection { key: string; usedAt: number }`
- `sshStore`: `init()`, `saved`, `recent`, `upsertHost(input)`, `deleteHost(id)`, `toggleFavorite(id)`, `markUsed(id)`, `recordRecent(connection)`, `importHosts(list: SshConfigHost[]) -> number`.
- `ssh-dialog.svelte` props: `open = $bindable(false)`, `onconnect: (connection: SshConnection) => void`.

- [ ] **Step 1: Implement SSH store** with Tauri Store `ssh.json` + localStorage fallback, sanitization, deduplicated recent list (cap 12), favorites, and idempotent import merge: skip existing by case-insensitive name or host/user/port; never overwrite existing entries. Ensure init is idempotent.
- [ ] **Step 2: Implement manager UI**: two-column modal with search + filters All/Recent/Favorites, host list with favorite toggles, add/edit form with validation, Save/Delete/Connect actions, Import `~/.ssh/config` invoking backend and showing imported count/error, empty states, keyboard Escape close. No secrets stored.
- [ ] **Step 3: Wire page connection flow**: build `ssh` args (`-p` if !=22, `-i` if identity), open SSH tab using display name or destination, record recent/mark used, focus active terminal; command palette and titlebar open manager.
- [ ] **Step 4: Run `bun run check` and `bun run build`**; fix issues.

### Task 4: Theme expansion and visual polish

**Files:**

- Modify: `src/lib/themes.ts`
- Modify: `src/routes/settings/+page.svelte`
- Modify: `src/routes/+page.svelte`
- Modify: `src/routes/layout.css`
- Modify: `src/lib/components/titlebar.svelte`

**Interfaces:**

- Existing `ThemePalette` contract unchanged; add IDs: `one-dark`, `rose-pine`, `kanagawa`, `solarized-dark`, `everforest`, `github-dimmed`, `ayu-mirage`, `synthwave-84`.

- [ ] **Step 1: Add eight themes** with complete `ui` and `terminal` tokens; keep existing IDs unchanged.
- [ ] **Step 2: Refresh settings theme picker**: add search/filter input and clearer swatch previews while keeping selection and live updates working.
- [ ] **Step 3: Polish workspace chrome/global styles**: active pane indicator, refined footer showing active pane info and pane count, consistent scrollbar/focus/transition styling, titlebar spacing and states. Keep reduced-motion splash behavior.
- [ ] **Step 4: Run `bun run check` and `bun run build`**; fix issues.

### Task 5: End-to-end verification

- [ ] **Step 1:** Run `bun run check` and confirm 0 errors and 0 warnings.
- [ ] **Step 2:** Run `bun run build` and confirm static site builds successfully.
- [ ] **Step 3:** Run `cargo test --manifest-path src-tauri/Cargo.toml` and confirm all tests pass, including SSH config tests.
- [ ] **Step 4:** Review changed files for stale `tabId`/`updateCwd` references, unused imports, and accessibility warnings; fix any found and re-run affected checks.
