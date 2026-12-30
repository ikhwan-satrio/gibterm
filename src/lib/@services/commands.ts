import { invoke } from '@tauri-apps/api/core';
import { tabStore } from '$lib/stores/tabs.svelte';
import type { PaletteCommand } from '$lib/stores/command-palette.svelte';
import { togglesStore } from '$lib/stores/toggle-state.svelte';
import { getFormatForDisplay } from '@tanstack/svelte-hotkeys';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Highlighter,
  Keyboard,
  PanelLeft,
  PanelRightClose,
  Rows2,
  Search,
  Server,
  Settings,
  Terminal,
  X
} from '@lucide/svelte';
import { terminalForPane } from '$lib/stores/terminal-registry';

export class CommandsService {
  private readonly formatForDisplay = getFormatForDisplay();

  readonly shortcuts = {
    palette: this.formatHotkeyDisplay('Mod+Shift+P'),
    sidebar: this.formatHotkeyDisplay('Mod+B'),
    settings: this.formatHotkeyDisplay('Mod+,'),
    search: this.formatHotkeyDisplay('Mod+Shift+F'),
    visual: this.formatHotkeyDisplay('Mod+Shift+Space'),
    splitRight: this.formatHotkeyDisplay('Mod+Shift+|'),
    splitDown: this.formatHotkeyDisplay('Mod+Shift+-'),
    closePane: this.formatHotkeyDisplay('Mod+Shift+Backspace'),
    nextPane: this.formatHotkeyDisplay('Mod+Shift+ArrowRight'),
    previousPane: this.formatHotkeyDisplay('Mod+Shift+ArrowLeft'),
    keybinds: this.formatHotkeyDisplay('Mod+/')
  };

  private formatHotkeyDisplay(combo: string): string {
    try {
      return this.formatForDisplay(combo as never);
    } catch {
      return combo;
    }
  }

  private activeTerminal() {
    return terminalForPane(tabStore.activePane?.id);
  }

  private closeActivePane() {
    if ((tabStore.activeTab?.panes.length ?? 0) <= 1) return;
    const pane = tabStore.activePane;
    if (pane) tabStore.closePane(pane.id);
  }

  private openSettings() {
    invoke('open_settings_window', { tab: null }).catch(console.error);
  }

  get commands(): PaletteCommand[] {
    return [
      {
        id: 'new-terminal',
        label: 'New Terminal Tab',
        category: 'Terminal',
        keywords: 'shell bash create',
        icon: Terminal,
        run: () => tabStore.addTab()
      },
      {
        id: 'new-ssh',
        label: 'New SSH Connection',
        category: 'Terminal',
        keywords: 'remote server connect',
        icon: Server,
        run: () => (togglesStore.sshOpen = true)
      },
      {
        id: 'search-terminal',
        label: 'Search Terminal Output',
        category: 'Terminal',
        keywords: 'find text scrollback output',
        shortcut: this.shortcuts.search,
        icon: Search,
        run: () => this.activeTerminal()?.openSearch()
      },
      {
        id: 'visual-terminal',
        label: 'Visual Select Output',
        category: 'Terminal',
        keywords: 'copy select lines keyboard vim visual',
        shortcut: this.shortcuts.visual,
        icon: Highlighter,
        run: () => this.activeTerminal()?.enterVisual('line')
      },
      {
        id: 'split-right',
        label: 'Split Pane Right',
        category: 'Panes',
        keywords: 'columns vertical side by side',
        shortcut: this.shortcuts.splitRight,
        icon: Columns2,
        run: () => tabStore.splitActive('row')
      },
      {
        id: 'split-down',
        label: 'Split Pane Down',
        category: 'Panes',
        keywords: 'rows horizontal stack',
        shortcut: this.shortcuts.splitDown,
        icon: Rows2,
        run: () => tabStore.splitActive('column')
      },
      {
        id: 'close-pane',
        label: 'Close Active Pane',
        category: 'Panes',
        keywords: 'split close exit',
        shortcut: this.shortcuts.closePane,
        icon: PanelRightClose,
        run: () => this.closeActivePane()
      },
      {
        id: 'focus-next-pane',
        label: 'Focus Next Pane',
        category: 'Panes',
        keywords: 'switch cycle split',
        shortcut: this.shortcuts.nextPane,
        icon: ChevronRight,
        run: () => tabStore.focusRelativePane(1)
      },
      {
        id: 'toggle-sidebar',
        label: 'Toggle Sidebar',
        category: 'View',
        keywords: 'explorer panel files',
        shortcut: this.shortcuts.sidebar,
        icon: PanelLeft,
        run: () => togglesStore.toggleSidebar()
      },
      {
        id: 'open-settings',
        label: 'Open Settings',
        category: 'Preferences',
        keywords: 'preferences configuration',
        shortcut: this.shortcuts.settings,
        icon: Settings,
        run: () => this.openSettings()
      },
      {
        id: 'show-keybinds',
        label: 'Show Keyboard Shortcuts',
        category: 'View',
        keywords: 'keybind keybinding hotkey help shortcuts',
        shortcut: this.shortcuts.keybinds,
        icon: Keyboard,
        run: () => (togglesStore.keybindsOpen = true)
      },
      {
        id: 'next-tab',
        label: 'Next Tab',
        category: 'Tabs',
        keywords: 'cycle switch',
        icon: ChevronRight,
        run: () => tabStore.activateRelative(1)
      },
      {
        id: 'previous-tab',
        label: 'Previous Tab',
        category: 'Tabs',
        keywords: 'cycle switch',
        icon: ChevronLeft,
        run: () => tabStore.activateRelative(-1)
      },
      {
        id: 'close-tab',
        label: 'Close Current Tab',
        category: 'Tabs',
        keywords: 'exit kill',
        icon: X,
        run: () => tabStore.closeActiveTab()
      }
    ];
  }
}

export const commandsService = new CommandsService();
