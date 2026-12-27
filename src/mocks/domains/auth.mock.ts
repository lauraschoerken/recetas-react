import type { AuthResponse, LoginData, User } from '@/models'

export const mockUser = (overrides: Partial<User> = {}): User => ({
	id: 1,
	email: 'laura@example.com',
	name: 'Laura',
	...overrides,
})

export const mockLoginData = (overrides: Partial<LoginData> = {}): LoginData => ({
	identifier: 'laura@example.com',
	password: 'Password123!',
	...overrides,
})

export const mockAuthResponse = (overrides: Partial<AuthResponse> = {}): AuthResponse => ({
	user: mockUser(),
	token: 'mock-jwt-token',
	...overrides,
})
