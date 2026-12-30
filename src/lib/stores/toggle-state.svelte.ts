export function createToggleState() {
  let sidebarOpen = $state(true);
  let sshOpen = $state(false);
  let keybindsOpen = $state(false);
  let splashVisible = $state(true);
  let splashLeaving = $state(false);


  return {
    get sidebarOpen() { return sidebarOpen; },
    set sidebarOpen(v: boolean) { sidebarOpen = v; },

    get sshOpen() { return sshOpen; },
    set sshOpen(v: boolean) { sshOpen = v; },

    get keybindsOpen() { return keybindsOpen; },
    set keybindsOpen(v: boolean) { keybindsOpen = v; },

    get splashVisible() { return splashVisible; },
    set splashVisible(v: boolean) { splashVisible = v; },

    get splashLeaving() { return splashLeaving; },
    set splashLeaving(v: boolean) { splashLeaving = v; },

    toggleSidebar() { sidebarOpen = !sidebarOpen; },
  };
}

export const togglesStore = createToggleState()
