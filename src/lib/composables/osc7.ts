const OSC7_MARKER = '\x1b]7;';
const ST = '\x1b\\';
const BEL = '\x07';

export function hasOsc7(bytes: Uint8Array): boolean {
	const last = bytes.length - 4;
	let i = bytes.indexOf(0x1b);
	while (i !== -1 && i <= last) {
		if (bytes[i + 1] === 0x5d && bytes[i + 2] === 0x37 && bytes[i + 3] === 0x3b) return true;
		i = bytes.indexOf(0x1b, i + 1);
	}
	return false;
}

export function parseOsc7Cwd(data: string): string | null {
	const start = data.indexOf(OSC7_MARKER);
	if (start === -1) return null;

	const uriStart = start + OSC7_MARKER.length;
	const uriEnd = findTerminator(data, uriStart);
	if (uriEnd === -1) return null;

	const uri = data.substring(uriStart, uriEnd);
	return extractPath(uri);
}

function findTerminator(data: string, start: number): number {
	for (let i = start; i < data.length; i++) {
		if (data.charCodeAt(i) === 0x07) return i;
		if (data[i] === '\x1b' && data[i + 1] === '\\') return i;
	}
	return -1;
}

function extractPath(uri: string): string | null {
	const pathStart = uri.indexOf('/', 8);
	if (pathStart === -1) return null;

	try {
		return decodeURIComponent(uri.substring(pathStart));
	} catch {
		return uri.substring(pathStart);
	}
}
