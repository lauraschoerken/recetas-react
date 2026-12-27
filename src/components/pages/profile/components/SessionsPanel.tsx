import './AccessPanel.scss'

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { UserSession } from '@/models'
import { accessService } from '@/services/access'
import { describeDevice } from '@/utils/describeDevice'
import { useDialog } from '@/utils/dialog/DialogContext'

export function SessionsPanel() {
	const { t, i18n } = useTranslation()
	const { toast, confirm } = useDialog()
	const [sessions, setSessions] = useState<UserSession[] | null>(null)
	const [failed, setFailed] = useState(false)
	const [busy, setBusy] = useState(false)

	const load = useCallback(async () => {
		try {
			setSessions(await accessService.getSessions())
			setFailed(false)
		} catch {
			setFailed(true)
		}
	}, [])

	useEffect(() => {
		load()
	}, [load])

	const run = async (action: () => Promise<unknown>) => {
		setBusy(true)
		try {
			await action()
			toast.success(t('profile.sessions.closed'))
		} catch {
			toast.error(t('profile.sessions.closeError'))
		} finally {
			await load()
			setBusy(false)
		}
	}

	const closeOthers = async () => {
		const ok = await confirm({
			title: t('profile.sessions.closeOthers'),
			message: t('profile.sessions.closeOthersConfirm'),
		})
		if (ok) await run(() => accessService.closeOtherSessions())
	}

	return (
		<div className='settings-card'>
			<h2 className='settings-card-title'>{t('profile.sessions.title')}</h2>
			<p className='settings-card-description'>{t('profile.sessions.desc')}</p>

			{failed && (
				<p role='alert'>
					{t('profile.sessions.loadError')}{' '}
					<button type='button' className='btn btn-secondary btn-sm' onClick={load}>
						{t('retry')}
					</button>
				</p>
			)}
			{!failed && !sessions && <p>{t('loading')}</p>}

			{sessions && (
				<>
					<ul className='access-list'>
						{sessions.map((session) => (
							<li key={session.id} className='access-list__item'>
								<div className='access-list__info'>
									<strong>
										{describeDevice(session.userAgent) ?? t('profile.sessions.unknownDevice')}
									</strong>
									<span className='access-list__detail'>
										{session.current
											? t('profile.sessions.current')
											: t('profile.sessions.lastSeen', {
													date: new Date(session.lastSeenAt).toLocaleString(i18n.language),
												})}
									</span>
								</div>
								{!session.current && (
									<button
										type='button'
										className='btn btn-secondary btn-sm'
										disabled={busy}
										onClick={() => run(() => accessService.closeSession(session.id))}>
										{t('profile.sessions.close')}
									</button>
								)}
							</li>
						))}
					</ul>
					{sessions.length > 1 && (
						<button
							type='button'
							className='btn btn-danger'
							disabled={busy}
							onClick={closeOthers}>
							{t('profile.sessions.closeOthers')}
						</button>
					)}
				</>
			)}
		</div>
	)
}
