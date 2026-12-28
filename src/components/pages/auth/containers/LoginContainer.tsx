import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'

import { authService } from '@/services/auth'

import { LoginForm } from '../components/LoginForm'

interface LoginContainerProps {
	onLogin?: () => void
}

export function LoginContainer({ onLogin }: LoginContainerProps) {
	const { t } = useTranslation()
	const [error, setError] = useState<string | null>(null)
	const [loading, setLoading] = useState(false)
	const navigate = useNavigate()
	const from = (useLocation().state as { from?: string } | null)?.from

	const handleSubmit = async (identifier: string, password: string) => {
		setError(null)
		setLoading(true)

		try {
			await authService.login({ identifier, password })
			onLogin?.()
			navigate(from ?? '/recipes')
		} catch (err) {
			setError(err instanceof Error ? err.message : t('auth.loginError'))
		} finally {
			setLoading(false)
		}
	}

	return <LoginForm onSubmit={handleSubmit} error={error} loading={loading} />
}
