export interface User {
	id: number
	email: string
	username?: string
	name: string
	imageUrl?: string
	role?: string
}

export interface UserSession {
	id: string
	userAgent: string | null
	createdAt: string
	lastSeenAt: string
	expiresAt: string
	current: boolean
}

export interface AccessKey {
	id: number
	name: string
	canWrite: boolean
	createdAt: string
	lastUsedAt: string | null
}

export interface CreatedAccessKey extends AccessKey {
	/** Solo llega al crearla. */
	key: string
}

/** Petición de Household para leer una cuenta. */
export interface PanelConsent {
	clientId: string
	redirectUri: string
	state: string
	codeChallenge: string
	codeChallengeMethod: string
	scopes: string[]
}

export interface PanelLink {
	id: string
	createdAt: string
	lastUsedAt: string | null
}

export interface AuthResponse {
	user: User
	token: string
}

export interface LoginData {
	/** Correo o nombre de usuario. */
	identifier: string
	password: string
}
