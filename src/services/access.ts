import type { AccessKey, CreatedAccessKey, UserSession } from '@/models'
import { api } from '@/services/api'

export const accessService = {
	getSessions(): Promise<UserSession[]> {
		return api.get('/auth/sessions')
	},

	closeSession(id: string): Promise<void> {
		return api.delete(`/auth/sessions/${id}`)
	},

	closeOtherSessions(): Promise<{ closed: number }> {
		return api.delete('/auth/sessions')
	},

	getKeys(): Promise<AccessKey[]> {
		return api.get('/access-keys')
	},

	createKey(name: string, canWrite: boolean): Promise<CreatedAccessKey> {
		return api.post('/access-keys', { name, canWrite })
	},

	removeKey(id: number): Promise<void> {
		return api.delete(`/access-keys/${id}`)
	},
}
