import './AuthForm.scss'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'

interface LoginFormProps {
	onSubmit: (identifier: string, password: string) => void
	error: string | null
	loading: boolean
}

export function LoginForm({ onSubmit, error, loading }: LoginFormProps) {
	const { t } = useTranslation()
	const [identifier, setIdentifier] = useState('')
	const [password, setPassword] = useState('')

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault()
		onSubmit(identifier, password)
	}

	return (
		<div className='auth-container'>
			<div className='auth-card'>
				<h1 className='auth-title'>{t('auth.login')}</h1>
				<p className='auth-subtitle'>{t('auth.loginSubtitle')}</p>

				<form onSubmit={handleSubmit} className='auth-form'>
					{error && <div className='auth-error'>{error}</div>}

					<div className='form-group'>
						<label className='form-label' htmlFor='login-identifier'>
							{t('auth.identifier')}
						</label>
						<input
							id='login-identifier'
							type='text'
							className='form-input'
							value={identifier}
							onChange={(e) => setIdentifier(e.target.value)}
							autoComplete='username'
							autoCapitalize='none'
							spellCheck={false}
							required
						/>
					</div>

					<div className='form-group'>
						<label className='form-label' htmlFor='login-password'>
							{t('auth.password')}
						</label>
						<input
							id='login-password'
							type='password'
							autoComplete='current-password'
							className='form-input'
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							placeholder='••••••••'
							required
						/>
					</div>

					<button type='submit' className='btn btn-primary auth-submit' disabled={loading}>
						{loading ? t('auth.loggingIn') : t('auth.enter')}
					</button>
				</form>

				<p className='auth-footer'>{t('auth.noAccount')}</p>
			</div>
		</div>
	)
}
