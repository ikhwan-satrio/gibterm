# Changelog

## [1.4.0] - 2026-12-30

### Added

- Split panes with horizontal and vertical splits, pane focus, and per-pane shells.
- SSH connection manager with saved hosts, favorites, recents, and `~/.ssh/config` import.
- Eight new themes: One Dark, Rosé Pine, Kanagawa, Solarized Dark, Everforest, GitHub Dimmed, Ayu Mirage, and Synthwave ’84.
- Theme search and palette swatches in settings.
- Keyboard shortcuts panel (`Mod+/`) with search, titlebar button, and command palette entry.
- macOS universal DMG release workflow alongside Linux and Windows builds.

### Changed

- Consolidated Linux, Windows, macOS, and flake updates into one release workflow.
- Pane labels now sit in a header bar instead of overlaying terminal output.
- Pane shells inherit the active working directory when splitting.
- Improved titlebar, pane chrome, and reduced-motion support.

### Fixed

- Text inputs no longer show an unwanted focus outline over custom focus styling.
- SSH initialization no longer races with tab creation or drops custom pane titles.

## [1.3.0] - 2026-12-29

### Added

- Command palette (`Ctrl+Shift+P`) with fuzzy command search.
- SSH connection dialog and SSH terminal tabs.
- Terminal output search (`Ctrl+Shift+F`) with case-sensitive and regex toggles.
- Keyboard visual mode (`Ctrl+Shift+Space`) for selecting and copying terminal output.
- Image preview when opening image files from the file tree.
- Splash screen using the Gibterm logo.
- File type detection for editor and preview actions.
- Refreshed Gibterm branding and application icons.

### Changed

- Double-clicking a file opens it in the configured terminal editor.
- Terminal keyboard handling now passes `Ctrl+C` through for interrupting processes and supports `Ctrl+Shift+C` for copying.
- Active terminal receives focus automatically when opened.
- Migrated global keyboard shortcuts to `@tanstack/svelte-hotkeys`.
- Updated dependency versions.

### Fixed

- Settings window route no longer returns 404 after a rebuild.
