import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { adminService, InstanceBackupStatus } from '@/services/admin'
import { useDialog } from '@/utils/dialog/DialogContext'

export function InstanceBackupPanel() {
	const { t, i18n } = useTranslation()
	const { toast } = useDialog()
	const [status, setStatus] = useState<InstanceBackupStatus | null>(null)

	const apply = useCallback(
		(request: Promise<InstanceBackupStatus>) =>
			request
				.then(setStatus)
				.catch((error) => toast.error(error instanceof Error ? error.message : String(error))),
		[toast]
	)

	useEffect(() => {
		apply(adminService.instanceBackup())
		// Solo al abrir.
		// eslint-disable-next-line
	}, [])

	useEffect(() => {
		if (!status?.running) return
		const timer = setTimeout(() => apply(adminService.instanceBackup()), 3000)
		return () => clearTimeout(timer)
	}, [status, apply])

	if (!status) return null
	const date = (value?: string) =>
		value ? new Date(value).toLocaleString(i18n.language) : t('admin.instanceBackup.never')

	return (
		<section className='admin-container__section'>
			<h2>{t('admin.instanceBackup.title')}</h2>
			<p>{t('admin.instanceBackup.description', { hour: status.hourUtc, keep: status.keep })}</p>
			{!status.available ? (
				<p role='status'>{t('admin.instanceBackup.unavailable')}</p>
			) : (
				<>
					<label>
						<input
							type='checkbox'
							checked={status.enabled}
							onChange={(event) => apply(adminService.setInstanceBackup(event.target.checked))}
						/>{' '}
						{t('admin.instanceBackup.enabled')}
					</label>
					<p>
						{t('admin.instanceBackup.lastSuccess', {
							date: date(status.lastSuccess),
							copies: status.copies,
						})}
					</p>
					{status.lastRun && !status.lastRun.ok && (
						<p role='alert'>
							{t('admin.instanceBackup.failed', {
								date: date(status.lastRun.at),
								message: status.lastRun.message,
							})}
						</p>
					)}
					<button
						type='button'
						className='btn btn-outline btn-sm'
						disabled={status.running}
						onClick={() => apply(adminService.runInstanceBackup())}>
						{t(status.running ? 'admin.instanceBackup.running' : 'admin.instanceBackup.run')}
					</button>
				</>
			)}
		</section>
	)
}
