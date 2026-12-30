import { api } from './api'

const API_MODE = (import.meta.env.VITE_API_MODE as 'mock' | 'api' | 'real' | undefined) ?? 'api'
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') ?? ''
const API_PREFIX = (import.meta.env.VITE_API_PREFIX as string | undefined) ?? '/api'
const API_URL = API_MODE === 'mock' ? '' : `${API_BASE}${API_PREFIX}`

export type MediaScope =
	| 'users'
	| 'recipes'
	| 'ingredients'
	| 'ingredient-overrides'
	| 'products'
	| 'product-overrides'
	| 'misc'

export interface LibraryImage {
	url: string
	name: string
	mine: boolean
}

class MediaService {
	async library(query: string, page = 1): Promise<{ items: LibraryImage[]; total: number }> {
		const params = new URLSearchParams({ q: query, page: String(page) })
		return api.get(`/media/library?${params}`)
	}

	async upload(file: File, scope: MediaScope): Promise<string> {
		const form = new FormData()
		form.append('image', file)
		form.append('scope', scope)
		const token = localStorage.getItem('token')
		const response = await fetch(`${API_URL}/media/upload`, {
			method: 'POST',
			headers: token ? { Authorization: `Bearer ${token}` } : undefined,
			body: form,
		})
		const data = await response.json().catch(() => ({}))
		if (!response.ok) throw new Error(data.error || 'No se pudo subir la imagen')
		return data.url
	}
}

export const mediaService = new MediaService()
