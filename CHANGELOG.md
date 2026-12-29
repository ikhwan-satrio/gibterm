# Changelog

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
