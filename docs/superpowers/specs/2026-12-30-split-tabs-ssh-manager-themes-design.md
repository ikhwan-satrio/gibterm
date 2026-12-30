# Split Tabs, SSH Manager, and Theme Expansion Design

## Intent

Make Gibterm comfortable for parallel terminal work and repeated SSH connections, while refreshing the workspace chrome and broadening the built-in color palette. Users should be able to split a tab into two terminal panes, manage SSH hosts without retyping connection details, and switch between a wider set of polished themes.

## Goals

- Each terminal tab can show one or two panes, split right (side by side) or down (stacked).
- New panes run their own PTY with the same terminal behavior as existing tabs (search, visual mode, themes, cwd tracking).
- The active pane is explicit; keyboard focus and command-palette actions target it.
- SSH connections can be saved, edited, deleted, favorited, searched, and reopened, with recent connections tracked.
- Import hosts from `~/.ssh/config` through a safe backend reader, without storing passwords or keys.
- Add at least eight new built-in color palettes and improve the visual polish of the titlebar, tabs, split chrome, SSH manager, status bar, and theme picker.
- Preserve existing behavior: editor tabs, image preview, command palette, search, visual mode, settings window, and splash screen.

## Non-goals

- Nested splits beyond two panes per tab or draggable pane resizing in this pass.
- Editing `~/.ssh/config` or writing SSH config files.
- Storing SSH passwords, passphrases, or private key contents.
- Supporting `Include`, `Match`, or wildcard host patterns from SSH config during import.
- Custom user-defined themes or a theme import format.
- macOS-specific release packaging changes.

## Constraints

- Svelte 5 runes mode is enforced; use existing stores/components and `$lib` conventions.
- Tauri commands are registered in `src-tauri/src/lib.rs`; existing filesystem commands are workspace-scoped, so SSH config reading needs a dedicated read-only command for the user's own config.
- Keep terminal registry keyed by pane IDs so multiple PTYs per tab remain independent.
- UI uses existing semantic CSS variables (`--gt-*`) from `themes.ts`; new themes provide both UI tokens and xterm palettes.
- No new external dependencies are required.
- All existing checks must pass: `bun run check`, `bun run build`, and Rust tests/checks for new backend code.

## Approaches

### Split panes

1. **Flat tabs as panes with a group id** — smallest diff, but makes the titlebar, active tab, and cwd semantics ambiguous. Rejected.
2. **Tab owns panes with a two-pane layout** — recommended. A tab holds one or two `Pane` objects plus `activePaneId` and layout orientation. Titlebar tabs stay tabs; each pane owns its terminal session and title. Clean ownership and minimal disruption to existing tab behavior.
3. **Recursive binary split tree** — fully general, but adds layout-tree rendering, resize, and focus traversal complexity that this request does not need yet. Deferred.

### SSH management

1. **Extend the current dialog with localStorage fields** — quick but does not provide a real manager, recent history, or config import. Rejected.
2. **Dedicated SSH store and manager modal backed by Tauri Store, with a Rust `~/.ssh/config` reader** — recommended. Saved hosts, recent connections, favorites, and import live in one place; parsing stays testable in Rust; no secrets are stored.
3. **Shell out to `ssh -G` or read the config in the frontend** — fragile, platform-dependent, and bypasses workspace filesystem boundaries. Rejected.

### Theme expansion

Extend the existing `ThemePalette` registry with eight new dark palettes (One Dark, Rosé Pine, Kanagawa, Solarized Dark, Everforest, GitHub Dimmed, Ayu Mirage, Synthwave '84) and improve the settings theme picker. No custom theme editor in this pass. This is the only sensible extension of the existing architecture.

## Design

### Tab and pane model

- `Tab` becomes `{ id, panes: Pane[], activePaneId, layout: 'single' | 'row' | 'column' }`.
- `Pane` contains the terminal identity and launch data previously on `Tab`: `id`, `title`, `cwd`, `kind`, `command`, `closeOnExit`.
- `TabStore` keeps existing tab operations (`addTab`, `setActive`, `closeTab`, `activateRelative`) and adds:
  - active pane helpers (`activePane`, `activePaneForTab`),
  - `splitActive(direction: 'row' | 'column')`: splits are available on terminal/SSH tabs and always create a new local terminal pane using the current pane's cwd with `closeOnExit: false`; if the tab already has two panes, direction changes the layout orientation. Editor tabs remain single-pane and split controls are disabled for them,
  - `closePane(paneId)` returning to the other pane and closing the tab only when the last pane closes,
  - `focusRelativePane(delta)` and `setActivePane(tabId, paneId)`.
- `terminal-registry` registers controllers by pane ID. `ShellTerminal`, search, visual mode, cwd updates, and `active` props all use pane IDs.
- `+page.svelte` renders each tab's panes in a flex container (`row` or `column`), hides inactive tabs with existing `visibility/pointer-events`, and gives the active pane an accent border/indicator. Both visible panes stay pointer-interactive: clicking or focusing a pane activates it and focuses its terminal; keyboard input only targets the active pane.
- `cwdStore` is driven only by the active local terminal pane. Background pane output updates that pane's stored cwd without moving the sidebar or status bar; switching to a local terminal pane resyncs `cwdStore`. Editor/SSH panes preserve the existing behavior of not replacing the sidebar cwd.
- Commands and titlebar controls expose split right, split down, close pane, and focus next pane. Existing chord conventions continue via TanStack hotkeys.
- Tab titles derive from the active pane's title; editor tabs continue working as single-pane tabs.

### SSH manager

- New `src/lib/stores/ssh.svelte.ts` persisted via Tauri Store (`ssh.json`, key `ssh`) with `localStorage` fallback:
  - `SavedHost { id, name, host, user, port, identityFile, favorite, createdAt, lastUsedAt }`
  - `recent` list of lightweight connection snapshots (host, user, port, identityFile, label, usedAt), updated on every connection, capped and deduplicated by connection target.
- `src-tauri/src/modules/ssh_config.rs` provides `ssh_config_list`: reads `$HOME/.ssh/config` read-only and parses exact host aliases into `{ alias, hostName, user, port, identityFile }`; skips wildcard/`Match` blocks, ignores comments, supports common directives case-insensitively. Unit tests cover parsing and edge cases.
- The SSH dialog becomes a wider manager:
  - left column: search, filters (All / Recent / Favorites), saved/recent host rows with favorite toggle, New and Import config actions;
  - right column: host form (name, host, user, port, identity file), Save, Connect, Delete, and inline validation;
  - Connect uses the system `ssh` binary with `-p` and `-i` only when non-default, opens a new SSH tab, and records a recent connection. Imported aliases only add hosts that do not already match an existing saved host by case-insensitive name or by host/user/port; existing saved entries are never overwritten, so user-edited data is preserved. Re-importing the same config is idempotent.
- No passwords or key contents are stored. Invalid host/port/identity input is rejected before spawning.
- Existing command palette "New SSH Connection" opens the manager; titlebar SSH button does the same.

### Visual refresh

- Titlebar: cleaner tab pills with active accent, better spacing, compact split controls, and clearer hover/focus states.
- Workspace: active pane border/compact pane label, subtle divider, refined status bar showing active pane info and pane count.
- SSH manager and command palette: consistent panel styling, section headers, improved empty states.
- Settings: theme cards show clearer palette swatches, more compact organization for the expanded set, and a search/filter input if needed for the larger grid.
- Global polish: consistent focus rings, scrollbar styling, and transitions; respect existing reduced-motion splash behavior.

### Themes

Add eight palettes to `themes.ts` with full `ui` and xterm `terminal` token sets: One Dark, Rosé Pine, Kanagawa, Solarized Dark, Everforest, GitHub Dimmed, Ayu Mirage, Synthwave '84. Keep all existing theme IDs stable so saved settings continue to load.

## Verification

- `bun run check` passes 0 errors/warnings.
- `bun run build` succeeds.
- `cargo test --manifest-path src-tauri/Cargo.toml` passes, including SSH config parser tests.
- Manual smoke checks in `bun tauri dev` when available: split right/down, close pane, focus switching, SSH host CRUD/recent/favorite/import, theme switching, search/visual mode inside split panes.
