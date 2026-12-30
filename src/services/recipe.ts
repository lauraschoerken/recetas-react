import type { CreateRecipeData, Recipe } from '@/models'
import { api } from '@/services/api'

const API_MODE = (import.meta.env.VITE_API_MODE as 'mock' | 'api' | 'real' | undefined) ?? 'api'
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') ?? ''
const API_PREFIX = (import.meta.env.VITE_API_PREFIX as string | undefined) ?? '/api'
const RECIPE_API_URL = API_MODE === 'mock' ? '' : `${API_BASE}${API_PREFIX}`

import type { BulkResult } from '@/utils/bulkResults'

export interface RecipeImportIngredientPreview {
	name?: string
	ingredientName?: string
	ingredient?: { name?: string }
	quantity?: number | string | null
	unit?: string | null
}

export interface RecipeImportOptionPreview extends RecipeImportIngredientPreview {
	isDefault?: boolean
	recipe?: RecipeImportPreviewItem
}

export interface RecipeImportPreviewItem {
	title?: string
	description?: string
	instructions?: string
	imageUrl?: string
	image?: string
	servings?: number
	cookTimeMinutes?: number
	cookTime?: number
	difficulty?: string
	ingredients?: RecipeImportIngredientPreview[]
	components?: Array<{
		name?: string
		options?: RecipeImportOptionPreview[]
	}>
}

export const normalizeRecipeJsonPayload = (payload: unknown): RecipeImportPreviewItem[] => {
	const parsed: unknown = typeof payload === 'string' ? JSON.parse(payload) : payload
	if (Array.isArray(parsed)) return parsed as RecipeImportPreviewItem[]
	if (!parsed || typeof parsed !== 'object') return []
	const record = parsed as Record<string, unknown>
	if (Array.isArray(record.recipes)) return record.recipes as RecipeImportPreviewItem[]
	if (Array.isArray(record.data)) return record.data as RecipeImportPreviewItem[]
	if (record.title || record.id) return [record as RecipeImportPreviewItem]
	return []
}

export type {
	CreateComponentData,
	CreateComponentOptionData,
	CreateRecipeData,
	Ingredient,
	IngredientVariant,
	Recipe,
	RecipeComponent,
	RecipeComponentOption,
	RecipeNutrition,
	UnitConversion,
} from '@/models'

export const recipeService = {
	async getAll(): Promise<Recipe[]> {
		const result = await api.get<{ data: Recipe[]; total: number }>('/recipes')
		return result.data
	},

	async setVisibility(ids: number[], isPublic: boolean, preview = false) {
		return api.post<{ results: BulkResult[]; exposedIngredients: string[] }>(
			'/recipes/visibility',
			{
				ids,
				isPublic,
				preview,
			}
		)
	},

	/** En el orden pedido; las que ya no se pueden ver o están ocultas no vuelven. */
	async getByIds(ids: number[]): Promise<Recipe[]> {
		const result = await api.get<{ data: Recipe[] }>(
			`/recipes?ids=${ids.join(',')}&pageSize=${ids.length}`
		)
		return ids.flatMap((id) => result.data.find((recipe) => recipe.id === id) ?? [])
	},

	async getAllPaginated(params: {
		page: number
		pageSize: number
		search?: string
		visibility?: 'all' | 'public' | 'mine' | 'private'
		hidden?: 'exclude' | 'only'
		ingredientIds?: number[]
		difficulty?: string
		minCookTime?: number
		maxCookTime?: number
		tagIds?: number[]
		excludeTagIds?: number[]
		sortBy?: string
		sortOrder?: string
		authorId?: number | null
		favorite?: boolean
	}): Promise<{ data: Recipe[]; total: number; hiddenTotal: number }> {
		const q = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) })
		if (params.search) q.set('search', params.search)
		if (params.visibility && params.visibility !== 'all') q.set('visibility', params.visibility)
		if (params.hidden === 'only') q.set('hidden', 'only')
		if (params.ingredientIds && params.ingredientIds.length > 0)
			q.set('ingredientIds', params.ingredientIds.join(','))
		if (params.difficulty) q.set('difficulty', params.difficulty)
		if (params.minCookTime != null) q.set('minCookTime', String(params.minCookTime))
		if (params.maxCookTime != null) q.set('maxCookTime', String(params.maxCookTime))
		if (params.tagIds && params.tagIds.length > 0) q.set('tagIds', params.tagIds.join(','))
		if (params.excludeTagIds && params.excludeTagIds.length > 0)
			q.set('excludeTagIds', params.excludeTagIds.join(','))
		if (params.sortBy) q.set('sortBy', params.sortBy)
		if (params.sortOrder) q.set('sortOrder', params.sortOrder)
		if (params.authorId != null) q.set('author', String(params.authorId))
		if (params.favorite) q.set('favorite', 'true')
		return api.get<{ data: Recipe[]; total: number; hiddenTotal: number }>(`/recipes?${q}`)
	},

	async getById(id: number): Promise<Recipe> {
		return api.get<Recipe>(`/recipes/${id}`)
	},

	async getAuthors(
		hidden: 'exclude' | 'only' = 'exclude'
	): Promise<{ id: number; name: string }[]> {
		const query = hidden === 'only' ? '?hidden=only' : ''
		return api.get<{ id: number; name: string }[]>(`/recipes/authors${query}`)
	},

	async create(data: CreateRecipeData): Promise<Recipe> {
		return api.post<Recipe>('/recipes', data)
	},

	async update(id: number, data: Partial<CreateRecipeData>): Promise<Recipe> {
		return api.put<Recipe>(`/recipes/${id}`, data)
	},

	async delete(id: number): Promise<void> {
		return api.delete(`/recipes/${id}`)
	},

	async hide(id: number): Promise<void> {
		return api.post(`/recipes/${id}/hide`, {})
	},

	async unhide(id: number): Promise<void> {
		return api.delete(`/recipes/${id}/hide`)
	},

	async favorite(id: number): Promise<void> {
		return api.post(`/recipes/${id}/favorite`, {})
	},

	async unfavorite(id: number): Promise<void> {
		return api.delete(`/recipes/${id}/favorite`)
	},

	async getFavorites(params: { page?: number; pageSize?: number; search?: string } = {}) {
		const q = new URLSearchParams()
		if (params.page) q.set('page', String(params.page))
		if (params.pageSize) q.set('pageSize', String(params.pageSize))
		if (params.search) q.set('search', params.search)
		return api.get<{ data: Recipe[]; total: number; hiddenTotal: number }>(
			`/recipes/favorites?${q}`
		)
	},

	async fork(id: number): Promise<Recipe> {
		return api.post<Recipe>(`/recipes/${id}/fork`, {})
	},

	async followSource(id: number): Promise<{ sourceRecipeId: number }> {
		return api.post<{ sourceRecipeId: number }>(`/recipes/${id}/follow-source`, {})
	},

	async suggestions(query: string, excludeRecipeId?: number): Promise<Recipe[]> {
		const q = new URLSearchParams({ q: query })
		if (excludeRecipeId) q.set('excludeRecipeId', String(excludeRecipeId))
		return api.get<Recipe[]>(`/recipes/suggestions?${q}`)
	},

	async getHidden(params: { page: number; pageSize: number; search?: string; authorId?: number }) {
		const q = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) })
		if (params.search) q.set('search', params.search)
		if (params.authorId != null) q.set('author', String(params.authorId))
		return api.get<{ data: Recipe[]; total: number; hiddenTotal: number }>(`/recipes/hidden?${q}`)
	},

	async exportCsv(ids: number[]): Promise<void> {
		const token = localStorage.getItem('token')
		const response = await fetch(`${RECIPE_API_URL}/recipes/export/csv?ids=${ids.join(',')}`, {
			headers: {
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
		})
		if (!response.ok) throw new Error('Error al exportar CSV')
		const blob = await response.blob()
		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		a.href = url
		a.download = 'recetas.csv'
		a.style.display = 'none'
		document.body.appendChild(a)
		a.click()
		a.remove()
		URL.revokeObjectURL(url)
	},

	async exportJson(ids: number[]): Promise<void> {
		const token = localStorage.getItem('token')
		const response = await fetch(`${RECIPE_API_URL}/recipes/export/json?ids=${ids.join(',')}`, {
			headers: {
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
		})
		if (!response.ok) throw new Error('Error al exportar JSON')
		const blob = await response.blob()
		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		a.href = url
		a.download = 'recetas.json'
		a.style.display = 'none'
		document.body.appendChild(a)
		a.click()
		a.remove()
		URL.revokeObjectURL(url)
	},

	async importFromCsv(
		file: File
	): Promise<{ importedCount: number; skipped: { title: string; id: number }[] }> {
		const csv = await file.text()
		return api.post<{ importedCount: number; skipped: { title: string; id: number }[] }>(
			'/recipes/import/csv',
			{ csv }
		)
	},

	async reviewImportJson(file: File): Promise<{
		needsReview: boolean
		recipes: RecipeImportPreviewItem[]
		conflicts: Array<{
			key: string
			recipeTitle: string
			ingredientName: string
			importedId: number | null
			importedName: string
			candidates: Array<{ id: number; name: string }>
		}>
	}> {
		const text = await file.text()
		return this.reviewImportJsonText(text)
	},

	async reviewImportJsonText(text: string): Promise<{
		needsReview: boolean
		recipes: RecipeImportPreviewItem[]
		conflicts: Array<{
			key: string
			recipeTitle: string
			ingredientName: string
			importedId: number | null
			importedName: string
			candidates: Array<{ id: number; name: string }>
		}>
	}> {
		const recipes = normalizeRecipeJsonPayload(text)
		const review = await api.post<{
			needsReview: boolean
			conflicts: Array<{
				key: string
				recipeTitle: string
				ingredientName: string
				importedId: number | null
				importedName: string
				candidates: Array<{ id: number; name: string }>
			}>
		}>('/recipes/import/json/review', { recipes })
		return { ...review, recipes }
	},

	async importFromJson(
		file: File,
		ingredientResolutions: Record<
			string,
			{ ingredientId?: number | null; name?: string; createNew?: boolean }
		> = {}
	): Promise<{ importedCount: number; skipped: { title: string; id: number }[] }> {
		const text = await file.text()
		return this.importFromJsonText(text, ingredientResolutions)
	},

	async importFromJsonText(
		text: string,
		ingredientResolutions: Record<
			string,
			{ ingredientId?: number | null; name?: string; createNew?: boolean }
		> = {}
	): Promise<{ importedCount: number; skipped: { title: string; id: number }[] }> {
		const recipes = normalizeRecipeJsonPayload(text)
		return api.post<{ importedCount: number; skipped: { title: string; id: number }[] }>(
			'/recipes/import/json',
			{ recipes, ingredientResolutions }
		)
	},
}
