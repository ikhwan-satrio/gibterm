const IMAGE_EXTENSIONS = new Set([
	'png',
	'jpg',
	'jpeg',
	'gif',
	'webp',
	'bmp',
	'svg',
	'ico',
	'avif',
	'tif',
	'tiff'
]);

export function isImageFile(name: string): boolean {
	const dot = name.lastIndexOf('.');
	if (dot <= 0 || dot === name.length - 1) return false;
	return IMAGE_EXTENSIONS.has(name.slice(dot + 1).toLowerCase());
}
