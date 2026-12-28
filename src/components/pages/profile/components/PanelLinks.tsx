import './AccessPanel.scss'

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { PanelLink } from '@/models'
import { panelService } from '@/services/panel'
import { useDialog } from '@/utils/dialog/DialogContext'

/** Conexiones con Household. No ocupa sitio si no hay ninguna. */
export function PanelLinks() {
	const { t, i18n } = useTranslation()
	const { toast, confirm } = useDialog()
	const [links, setLinks] = useState<PanelLink[]>([])
	const [busy, setBusy] = useState(false)

	const load = useCallback(async () => {
		try {
			setLinks(await panelService.getLinks())
		} catch {
			toast.error(t('profile.panel.loadError'))
		}
	}, [])

	useEffect(() => {
		load()
	}, [load])

	const remove = async (link: PanelLink) => {
		const ok = await confirm({
			title: t('profile.panel.remove'),
			message: t('profile.panel.removeConfirm'),
		})
		if (!ok) return
		setBusy(true)
		try {
			await panelService.removeLink(link.id)
			toast.success(t('profile.panel.removed'))
		} catch {
			toast.error(t('profile.panel.removeError'))
		} finally {
			await load()
			setBusy(false)
		}
	}

	if (links.length === 0) return null

	return (
		<div className='settings-card access-links'>
			<h2 className='settings-card-title'>{t('profile.panel.title')}</h2>
			<p className='settings-card-description'>{t('profile.panel.desc')}</p>
			<ul className='access-list'>
				{links.map((link) => (
					<li key={link.id} className='access-list__item'>
						<div className='access-list__info'>
							<strong>Household</strong>
							<span className='access-list__detail'>
								{t('profile.panel.since', {
									date: new Date(link.createdAt).toLocaleString(i18n.language),
								})}
							</span>
						</div>
						<button
							type='button'
							className='btn btn-secondary btn-sm'
							disabled={busy}
							onClick={() => remove(link)}>
							{t('profile.panel.remove')}
						</button>
					</li>
				))}
			</ul>
		</div>
	)
}
