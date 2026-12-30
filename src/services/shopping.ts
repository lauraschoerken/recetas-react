import type {
	AddWeekPlanResult,
	ConsumeResult,
	CookResult,
	CreateWeekPlanData,
	ShoppingItem,
	WeekPlan,
	WeekPlanImportEntry,
} from '@/models'
import { api } from '@/services/api'

const API_MODE = (import.meta.env.VITE_API_MODE as 'mock' | 'api' | 'real' | undefined) ?? 'api'
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') ?? ''
const API_PREFIX = (import.meta.env.VITE_API_PREFIX as string | undefined) ?? '/api'
const SHOPPING_API_URL = API_MODE === 'mock' ? '' : `${API_BASE}${API_PREFIX}`

export type {
	AddWeekPlanResult,
	ConsumeResult,
	CookResult,
	CreateWeekPlanData,
	ShoppingItem,
	WeekPlan,
	WeekPlanImportEntry,
	WeekPlanType,
} from '@/models'

export interface DislikedItem {
	type: 'ingredient' | 'product'
	id: number
	name: string
	imageUrl?: string | null
	note?: string | null
	createdAt: string
}

export const shoppingService = {
	async getWeekPlan(startDate: string, endDate: string): Promise<WeekPlan[]> {
		const range = new URLSearchParams({ startDate, endDate })
		return api.get<WeekPlan[]>(`/week-plan?${range}`)
	},

	async addToWeekPlan(data: CreateWeekPlanData): Promise<AddWeekPlanResult> {
		return api.post<AddWeekPlanResult>('/week-plan', data)
	},

	async importWeekPlanJson(
		payload: unknown
	): Promise<{ importedCount: number; entries: WeekPlan[] }> {
		const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload
		const entries: WeekPlanImportEntry[] = Array.isArray(parsed)
			? parsed
			: Array.isArray((parsed as { entries?: unknown[] })?.entries)
				? ((parsed as { entries: WeekPlanImportEntry[] }).entries ?? [])
				: []
		if (entries.length === 0) throw new Error('El JSON no contiene entradas')
		return api.post<{ importedCount: number; entries: WeekPlan[] }>('/week-plan/import', {
			entries,
		})
	},

	async removeFromWeekPlan(id: number): Promise<void> {
		return api.delete(`/week-plan/${id}`)
	},

	async updatePlanDate(id: number, plannedDate: string): Promise<WeekPlan> {
		return api.put<WeekPlan>(`/week-plan/${id}`, { plannedDate })
	},

	async getShoppingList(startDate?: string, endDate?: string): Promise<ShoppingItem[]> {
		const params = new URLSearchParams()
		if (startDate) params.set('startDate', startDate)
		if (endDate) params.set('endDate', endDate)
		const query = params.toString()
		return api.get<ShoppingItem[]>(`/shopping-list${query ? `?${query}` : ''}`)
	},

	async markAsCooked(
		planId: number,
		leftoverServings: number = 0,
		leftoverLocation: string = 'nevera'
	): Promise<CookResult> {
		return api.post<CookResult>(`/week-plan/${planId}/cook`, { leftoverServings, leftoverLocation })
	},

	async markAsConsumed(
		planId: number,
		options?: { myPercentage?: number; householdShares?: { userId: number; percentage: number }[] }
	): Promise<ConsumeResult> {
		return api.post<ConsumeResult>(`/week-plan/${planId}/consume`, options ?? {})
	},

	async addManualItems(
		items: { ingredientId: number; quantity: number; unit: string }[]
	): Promise<{ added: number; dislikedIngredientIds: number[] }> {
		return api.post<{ added: number; dislikedIngredientIds: number[] }>('/shopping-list/add', {
			items,
		})
	},

	async deleteManualItem(ingredientId: number): Promise<void> {
		return api.delete<void>(`/shopping-list/manual/${ingredientId}`)
	},

	async getDislikes(): Promise<DislikedItem[]> {
		return api.get<DislikedItem[]>('/preferences/dislikes')
	},

	async markIngredientDisliked(ingredientId: number, note?: string): Promise<void> {
		return api.post(`/preferences/dislikes/ingredient/${ingredientId}`, { note })
	},

	async markProductDisliked(productId: number, note?: string): Promise<void> {
		return api.post(`/preferences/dislikes/product/${productId}`, { note })
	},

	async removeDislike(type: 'ingredient' | 'product', id: number): Promise<void> {
		return api.delete(`/preferences/dislikes/${type}/${id}`)
	},

	async downloadShoppingPdf(
		items: { name: string; quantityToBuy: number; unit: string }[],
		weekLabel?: string
	): Promise<void> {
		const token = localStorage.getItem('token')
		const response = await fetch(`${SHOPPING_API_URL}/shopping-list/export/pdf`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
			body: JSON.stringify({ items, weekLabel }),
		})
		if (!response.ok) throw new Error('Error al generar PDF')
		const blob = await response.blob()
		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		a.href = url
		a.download = 'lista-compra.pdf'
		a.style.display = 'none'
		document.body.appendChild(a)
		a.click()
		a.remove()
		URL.revokeObjectURL(url)
	},
}
