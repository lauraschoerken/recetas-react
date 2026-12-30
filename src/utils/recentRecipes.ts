// Solo ids, por cuenta y en este navegador: título y foto se piden de nuevo con sus permisos.
const LIMIT = 4
const key = (userId: number) => `recentRecipes:v1:${userId}`

export function readRecent(userId: number): number[] {
	try {
		const value: unknown = JSON.parse(localStorage.getItem(key(userId)) ?? '[]')
		return Array.isArray(value) ? value.filter(Number.isInteger).slice(0, LIMIT) : []
	} catch {
		return []
	}
}

export function recordRecent(userId: number, recipeId: number): void {
	try {
		const next = [recipeId, ...readRecent(userId).filter((id) => id !== recipeId)]
		localStorage.setItem(key(userId), JSON.stringify(next.slice(0, LIMIT)))
	} catch {
		// Sin almacenamiento no hay historial; la receta se ve igual.
	}
}

export function clearRecent(userId: number): void {
	try {
		localStorage.removeItem(key(userId))
	} catch {
		// Nada que borrar.
	}
}
