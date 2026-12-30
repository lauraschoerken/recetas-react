/** Pide al servidor propio una miniatura. Las fotos externas van tal cual. */
export function thumbnail<T extends string | null | undefined>(url: T, width: number): T {
	if (!url || !url.includes('/recipe-images/')) return url
	return `${url}${url.includes('?') ? '&' : '?'}w=${width}` as T
}
