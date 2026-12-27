import type { AuthResponse, LoginData, User } from '@/models'
import { api } from '@/services/api'

export type { AuthResponse, LoginData, User } from '@/models'

async function closeServerSession(): Promise<void> {
	try {
		await api.post('/auth/logout', {})
	} catch {
		// Sin conexión se sale igual en este dispositivo.
	}
}

export const authService = {
	async login(data: LoginData): Promise<AuthResponse> {
		const response = await api.post<AuthResponse>('/auth/login', data)
		localStorage.setItem('token', response.token)
		localStorage.setItem('user', JSON.stringify(response.user))
		return response
	},

	/** Sale de inmediato y avisa al servidor para que cierre la sesión. */
	logout(): void {
		void closeServerSession()
		localStorage.removeItem('token')
		localStorage.removeItem('user')
	},

	getUser(): User | null {
		const user = localStorage.getItem('user')
		if (!user) return null
		try {
			return JSON.parse(user)
		} catch {
			localStorage.removeItem('user')
			return null
		}
	},

	isAuthenticated(): boolean {
		return !!localStorage.getItem('token')
	},

	isAdmin(): boolean {
		const user = this.getUser()
		return user?.role === 'ADMIN'
	},

	async updateAccount(data: {
		name?: string
		email?: string
		username?: string
		imageUrl?: string
	}): Promise<User> {
		const user = await api.put<User>('/auth/account', data)
		localStorage.setItem('user', JSON.stringify(user))
		return user
	},

	async changePassword(
		currentPassword: string,
		newPassword: string
	): Promise<{ success: boolean }> {
		return api.post('/auth/change-password', { currentPassword, newPassword })
	},

	async getMe(): Promise<User> {
		return api.get<User>('/auth/me')
	},
}
