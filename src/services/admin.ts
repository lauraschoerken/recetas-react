import { api } from '@/services/api'

export interface InstanceBackupStatus {
	available: boolean
	enabled: boolean
	running: boolean
	hourUtc: number
	keep: number
	copies: number
	lastSuccess?: string
	lastRun?: { at: string; ok: boolean; message?: string }
}

export interface AuditRecent {
	type: 'recipe' | 'ingredient'
	id: number
	name: string
	creatorName: string | null
	status: string
	createdAt: string
}

export interface RecipeFinding {
	id: number
	title: string
	issues: string[]
}

export interface AuditEvent {
	id: number
	entityType: 'recipe' | 'ingredient'
	entityId: number
	action: 'CREATE' | 'UPDATE' | 'DELETE'
	label: string | null
	actorName: string | null
	fields: string[]
	createdAt: string
}

export interface ExternalImage {
	url: string
	uses: Array<{ type: string; id: number; name: string }>
}

export interface SupermarketPriceResult {
	query: string
	offers: {
		retailer: string
		name: string
		price: number
		unitPrice: number | null
		unit: string | null
		match: 'exact' | 'substitute' | 'unknown'
		sourceUrl: string | null
	}[]
}

export interface AdminUser {
	id: number
	name: string
	email: string
	username?: string | null
	role: string
	imageUrl?: string
	createdAt: string
}

export interface PendingIngredientVariant {
	id: number
	name: string
	isDefault: boolean
	calories?: number | null
	protein?: number | null
	carbs?: number | null
	fat?: number | null
	fiber?: number | null
	weightFactor: number
}

export interface PendingIngredientConversion {
	id: number
	unitName: string
	gramsPerUnit: number
}

export interface PendingIngredient {
	id: number
	name: string
	unit: string
	status: string
	imageUrl?: string | null
	defaultLocation?: string | null
	createdByUserId?: number
	createdBy?: { id: number; name: string; email: string }
	variants: PendingIngredientVariant[]
	conversions: PendingIngredientConversion[]
}

export interface Proposal {
	id: number
	type: string
	status: string
	proposedByUserId: number
	proposedBy: { id: number; name: string; email: string }
	reviewedBy?: { id: number; name: string }
	ingredientId: number
	ingredient: { id: number; name: string }
	variantId?: number
	variant?: { id: number; name: string }
	fieldName?: string
	currentValue?: unknown
	proposedValue?: unknown
	adminNote?: string
	createdAt: string
}

export type IngredientAuditIssue =
	| 'MISSING_IMAGE'
	| 'MISSING_MACROS'
	| 'POSSIBLE_DUPLICATE'
	| 'UNREVIEWED'

export interface AuditedIngredient extends PendingIngredient {
	preferredUnit?: string | null
	createdAt: string
	updatedAt: string
	reviewedAt?: string | null
	reviewedByUserId?: number | null
	issues: IngredientAuditIssue[]
	duplicateCandidates: Array<{
		id: number
		name: string
		score: number
		variants: PendingIngredientVariant[]
		conversions: PendingIngredientConversion[]
	}>
	usage: {
		recipes: number
		home: number
		shopping: number
		weekPlans: number
		stores: number
		settings: number
		total: number
	}
}

export interface IngredientImportChange {
	path: string
	before: unknown
	after: unknown
	impactedReferences: number
	risk: 'normal' | 'structural'
}

export interface IngredientImportPreview {
	valid: boolean
	overview: {
		received: number
		changed: number
		unchanged: number
		totalChanges: number
		impactedReferences: number
		structuralChanges: number
	}
	ingredients: Array<{
		id: number
		name: string
		changes: IngredientImportChange[]
		usageTotal: number
		impactedReferences: number
		omittedPreserved: { variants: string[]; conversions: string[]; tags: string[] }
	}>
}

export type ExternalFoodSource = 'USDA' | 'OPEN_FOOD_FACTS'

export interface ExternalFoodCandidate {
	source: ExternalFoodSource
	externalId: string
	name: string
	imageUrl: string | null
	unit: 'g' | 'ml'
	calories: number | null
	protein: number | null
	carbs: number | null
	fat: number | null
	fiber: number | null
	brand?: string | null
	raw: unknown
}

export interface MediaSyncResult {
	checked: number
	localized: number
	skipped: number
	failed: Array<{ type: string; id: number; url: string; error: string }>
}

class AdminService {
	searchSupermarketPrices(query: string): Promise<SupermarketPriceResult> {
		return api.post('/admin/supermarket-prices/search', { query })
	}

	async getUsers(params?: {
		page?: number
		pageSize?: number
		search?: string
	}): Promise<{ data: AdminUser[]; total: number }> {
		const q = new URLSearchParams()
		if (params?.page) q.set('page', String(params.page))
		if (params?.pageSize) q.set('pageSize', String(params.pageSize))
		if (params?.search) q.set('search', params.search)
		return api.get<{ data: AdminUser[]; total: number }>(`/admin/users?${q}`)
	}

	async createUser(data: {
		name: string
		email: string
		username?: string
		password: string
	}): Promise<AdminUser> {
		return api.post<AdminUser>('/admin/users', data)
	}

	async setRole(userId: number, role: 'USER' | 'ADMIN'): Promise<AdminUser> {
		return api.put<AdminUser>(`/admin/users/${userId}/role`, { role })
	}

	async setAccess(
		userId: number,
		data: { username?: string; password?: string }
	): Promise<{ id: number; username: string | null }> {
		return api.put(`/admin/users/${userId}/access`, data)
	}

	async deleteUser(userId: number): Promise<void> {
		return api.delete(`/admin/users/${userId}`)
	}

	async getPendingIngredients(): Promise<PendingIngredient[]> {
		return api.get<PendingIngredient[]>('/admin/ingredients/pending')
	}

	async searchExternalIngredients(
		source: ExternalFoodSource,
		query: string
	): Promise<ExternalFoodCandidate[]> {
		const params = new URLSearchParams({ source, q: query })
		return api.get(`/admin/ingredients/external/search?${params}`)
	}

	async importExternalIngredient(candidate: ExternalFoodCandidate): Promise<PendingIngredient> {
		return api.post('/admin/ingredients/external/import', candidate)
	}

	async instanceBackup(): Promise<InstanceBackupStatus> {
		return api.get('/admin/instance-backup')
	}

	async setInstanceBackup(enabled: boolean): Promise<InstanceBackupStatus> {
		return api.put('/admin/instance-backup', { enabled })
	}

	async runInstanceBackup(): Promise<InstanceBackupStatus> {
		return api.post('/admin/instance-backup/run', {})
	}

	async recentItems(): Promise<AuditRecent[]> {
		return api.get('/admin/audit/recent')
	}

	async recipeQuality(
		issue: string,
		page: number
	): Promise<{ items: RecipeFinding[]; total: number }> {
		return api.get(`/admin/audit/recipes?${new URLSearchParams({ issue, page: String(page) })}`)
	}

	async dismissFinding(
		type: 'recipe' | 'ingredient',
		entityId: number,
		rule: string
	): Promise<void> {
		await api.post('/admin/audit/dismiss', { type, entityId, rule })
	}

	async auditHistory(
		record: { type: string; id: number } | null,
		page: number
	): Promise<{ items: AuditEvent[]; total: number }> {
		const query = new URLSearchParams({ page: String(page) })
		if (record) {
			query.set('type', record.type)
			query.set('entityId', String(record.id))
		}
		return api.get(`/admin/audit/history?${query}`)
	}

	async externalImages(): Promise<ExternalImage[]> {
		return api.get('/admin/media/external')
	}

	async migrateImages(
		urls: string[]
	): Promise<{ results: Array<{ url: string; result: string; error?: string }> }> {
		return api.post('/admin/media/migrate', { urls })
	}

	async syncMedia(): Promise<MediaSyncResult> {
		return api.post('/admin/media/sync', {})
	}

	async getPendingProposals(): Promise<Proposal[]> {
		return api.get<Proposal[]>('/admin/proposals/pending')
	}

	async getIngredientAudit(params: {
		page: number
		pageSize: number
		search?: string
		issue?: IngredientAuditIssue | 'ALL'
	}): Promise<{
		data: AuditedIngredient[]
		total: number
		page: number
		pageSize: number
		summary: Record<IngredientAuditIssue, number>
	}> {
		const query = new URLSearchParams({
			page: String(params.page),
			pageSize: String(params.pageSize),
		})
		if (params.search) query.set('search', params.search)
		if (params.issue && params.issue !== 'ALL') query.set('issue', params.issue)
		return api.get(`/admin/ingredients/audit?${query}`)
	}

	async exportIngredients(ids: number[]): Promise<Record<string, unknown>> {
		return api.post<Record<string, unknown>>('/admin/ingredients/audit/export', { ids })
	}

	async validateIngredientImport(payload: unknown): Promise<IngredientImportPreview> {
		return api.post('/admin/ingredients/audit/import', { payload, dryRun: true })
	}

	async importIngredients(
		payload: unknown
	): Promise<IngredientImportPreview & { updated: number }> {
		return api.post('/admin/ingredients/audit/import', { payload, dryRun: false })
	}

	async markIngredientReviewed(id: number): Promise<void> {
		return api.patch(`/admin/ingredients/${id}/reviewed`, {})
	}

	async mergeIngredients(targetId: number, sourceIds: number[]): Promise<void> {
		return api.post('/admin/ingredients/merge', { targetId, sourceIds })
	}

	async approveIngredient(id: number): Promise<void> {
		return api.patch(`/ingredients/${id}/approve`, {})
	}

	async rejectIngredient(id: number): Promise<void> {
		return api.patch(`/ingredients/${id}/reject`, {})
	}

	async reviewProposal(
		proposalId: number,
		status: 'ACCEPTED' | 'REJECTED',
		adminNote?: string
	): Promise<Proposal> {
		return api.put<Proposal>(`/ingredient-proposals/${proposalId}/review`, { status, adminNote })
	}
}

export const adminService = new AdminService()
