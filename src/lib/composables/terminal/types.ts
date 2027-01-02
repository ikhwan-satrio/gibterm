import type { PtyCommand } from '../pty';

export type VisualMode = 'line' | 'char';

export interface TerminalUiState {
	searchOpen: boolean;
	searchQuery: string;
	searchCaseSensitive: boolean;
	searchRegex: boolean;
	searchResultIndex: number;
	searchResultCount: number;
	searchFocusToken: number;
	visualMode: VisualMode | null;
	visualRow: number;
	visualCol: number;
	visualLines: number;
	copied: boolean;
}

export interface TerminalController {
	ui: TerminalUiState;
	focus(): void;
	insertText(text: string): void;
	openSearch(): void;
	closeSearch(): void;
	setSearchQuery(query: string): void;
	toggleSearchCase(): void;
	toggleSearchRegex(): void;
	findNext(): void;
	findPrevious(): void;
	toggleVisual(): void;
	enterVisual(mode?: VisualMode): void;
	exitVisual(clearSelection?: boolean): void;
	copyVisual(): void;
}

export interface TerminalProps {
	cwd?: string;
	command?: PtyCommand | null;
	isActive?: () => boolean;
	isVisible?: () => boolean;
	onCwdChange?: (cwd: string) => void;
	onExit?: (code: number) => void;
}
