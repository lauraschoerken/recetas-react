import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { adminService, ExternalImage } from '@/services/admin'
import { useDialog } from '@/utils/dialog/DialogContext'

export function ExternalImagesPanel() {
	const { t } = useTranslation()
	const { confirm, toast } = useDialog()
	const [items, setItems] = useState<ExternalImage[] | null>(null)
	const [selected, setSelected] = useState<Set<string>>(new Set())
	const [failures, setFailures] = useState<Record<string, string>>({})
	const [busy, setBusy] = useState(false)

	// Solo lee la base de datos: no se consulta ningún dominio externo.
	const load = () =>
		adminService
			.externalImages()
			.then(setItems)
			.catch(() => toast.error(t('admin.media.error')))

	const toggle = (url: string) =>
		setSelected((previous) => {
			const next = new Set(previous)
			if (!next.delete(url)) next.add(url)
			return next
		})

	const migrate = async () => {
		const urls = [...selected]
		const uses = items!
			.filter((item) => selected.has(item.url))
			.reduce((n, item) => n + item.uses.length, 0)
		const accepted = await confirm({
			title: t('admin.media.confirmTitle'),
			message: t('admin.media.migrateConfirm', { count: urls.length, uses }),
		})
		if (!accepted) return
		setBusy(true)
		try {
			const { results } = await adminService.migrateImages(urls)
			const failed = results.filter((item) => item.result !== 'migrated')
			setFailures(Object.fromEntries(failed.map((item) => [item.url, item.error ?? item.result])))
			setSelected(new Set(failed.map((item) => item.url)))
			toast[failed.length ? 'error' : 'success'](
				t('admin.media.migrateResult', {
					done: results.length - failed.length,
					failed: failed.length,
				})
			)
			await load()
		} catch {
			toast.error(t('admin.media.error'))
		} finally {
			setBusy(false)
		}
	}

	return (
		<div className='external-images'>
			<h3>{t('admin.media.externalTitle')}</h3>
			<div className='external-images__actions'>
				<button type='button' className='btn btn-outline btn-sm' onClick={load}>
					{t('admin.media.externalList')}
				</button>
				{items && items.length > 0 && (
					<>
						<button
							type='button'
							className='btn btn-outline btn-sm'
							onClick={() =>
								navigator.clipboard.writeText(
									items
										.map((item) => `${item.url}\t${item.uses.map((use) => use.name).join(', ')}`)
										.join('\n')
								)
							}>
							{t('admin.media.copyList')}
						</button>
						<button
							type='button'
							className='btn btn-primary btn-sm'
							disabled={busy || selected.size === 0 || selected.size > 50}
							onClick={migrate}>
							{t('admin.media.migrate', { count: selected.size })}
						</button>
					</>
				)}
			</div>
			{items?.length === 0 && <p>{t('admin.media.externalEmpty')}</p>}
			<ul className='external-images__list'>
				{items?.map((item) => (
					<li key={item.url}>
						<label>
							<input
								type='checkbox'
								checked={selected.has(item.url)}
								onChange={() => toggle(item.url)}
							/>{' '}
							<span>{item.url}</span>
						</label>
						<small>
							{item.uses
								.map((use) => `${use.name} (${t(`admin.media.type.${use.type}` as never)})`)
								.join(', ')}
						</small>
						{failures[item.url] && <small role='alert'>{failures[item.url]}</small>}
					</li>
				))}
			</ul>
		</div>
	)
}
