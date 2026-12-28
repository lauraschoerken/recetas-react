import '../components/AuthForm.scss'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'

import type { PanelConsent } from '@/models'
import { authService } from '@/services/auth'
import { panelService } from '@/services/panel'

const SCOPES = ['profile.read', 'mealplan.read', 'shopping.read']

function readRequest(search: string): PanelConsent | null {
	const query = new URLSearchParams(search)
	const value = (name: string) => query.get(name) ?? ''
	const scopes = value('scope').split(' ').filter(Boolean)
	if (
		value('client_id') !== 'household' ||
		!value('redirect_uri') ||
		!value('state') ||
		!value('code_challenge') ||
		scopes.length === 0 ||
		scopes.some((scope) => !SCOPES.includes(scope))
	) {
		return null
	}
	return {
		clientId: 'household',
		redirectUri: value('redirect_uri'),
		state: value('state'),
		codeChallenge: value('code_challenge'),
		codeChallengeMethod: value('code_challenge_method'),
		scopes,
	}
}

interface PanelConsentContainerProps {
	onRedirect?: (url: string) => void
}

export function PanelConsentContainer({
	onRedirect = (url) => window.location.assign(url),
}: PanelConsentContainerProps) {
	const { t } = useTranslation()
	const request = readRequest(useLocation().search)
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const decide = async (approved: boolean) => {
		if (!request) return
		setBusy(true)
		setError(null)
		try {
			onRedirect(await panelService.authorize(request, approved))
		} catch (err) {
			setError(err instanceof Error ? err.message : t('profile.panel.linkError'))
			setBusy(false)
		}
	}

	return (
		<div className='auth-container'>
			<div className='auth-card'>
				<h1 className='auth-title'>{t('profile.panel.consentTitle')}</h1>
				{request ? (
					<>
						<p>{t('profile.panel.consentIntro', { name: authService.getUser()?.name ?? '' })}</p>
						<ul className='auth-scopes'>
							{request.scopes.map((scope) => (
								<li key={scope}>{t(`profile.panel.scopes.${scope.split('.')[0]}`)}</li>
							))}
						</ul>
						<p>{t('profile.panel.consentLimits')}</p>
						{error && (
							<div className='auth-error' role='alert'>
								{error}
							</div>
						)}
						<div className='auth-actions'>
							<button
								type='button'
								className='btn btn-secondary'
								disabled={busy}
								onClick={() => decide(false)}>
								{t('cancel')}
							</button>
							<button
								type='button'
								className='btn btn-primary'
								disabled={busy}
								onClick={() => decide(true)}>
								{t('profile.panel.allow')}
							</button>
						</div>
					</>
				) : (
					<>
						<div className='auth-error' role='alert'>
							{t('profile.panel.invalid')}
						</div>
						<p>
							<Link className='link' to='/'>
								{t('profile.panel.goHome')}
							</Link>
						</p>
					</>
				)}
			</div>
		</div>
	)
}
