import './AccessPanel.scss'

import { FormEvent, useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { AccessKey, CreatedAccessKey } from '@/models'
import { accessService } from '@/services/access'
import { copyTextToClipboard } from '@/utils/clipboard'
import { useDialog } from '@/utils/dialog/DialogContext'

export function AssistantPanel() {
	const { t, i18n } = useTranslation()
	const { toast, confirm } = useDialog()
	const [keys, setKeys] = useState<AccessKey[] | null>(null)
	const [failed, setFailed] = useState(false)
	const [busy, setBusy] = useState(false)
	const [name, setName] = useState('')
	const [canWrite, setCanWrite] = useState(false)
	const [created, setCreated] = useState<CreatedAccessKey | null>(null)
	const address = `${window.location.origin}/api/mcp`

	const load = useCallback(async () => {
		try {
			setKeys(await accessService.getKeys())
			setFailed(false)
		} catch {
			setFailed(true)
		}
	}, [])

	useEffect(() => {
		load()
	}, [load])

	const create = async (event: FormEvent) => {
		event.preventDefault()
		setBusy(true)
		try {
			setCreated(await accessService.createKey(name.trim(), canWrite))
			setName('')
			setCanWrite(false)
			await load()
		} catch (error) {
			toast.error(error instanceof Error ? error.message : t('profile.assistant.createError'))
		} finally {
			setBusy(false)
		}
	}

	const remove = async (key: AccessKey) => {
		const ok = await confirm({
			title: t('profile.assistant.remove'),
			message: t('profile.assistant.removeConfirm', { name: key.name }),
		})
		if (!ok) return
		setBusy(true)
		try {
			await accessService.removeKey(key.id)
			if (created?.id === key.id) setCreated(null)
			toast.success(t('profile.assistant.removed'))
		} catch {
			toast.error(t('profile.assistant.removeError'))
		} finally {
			await load()
			setBusy(false)
		}
	}

	const copy = async (text: string) => {
		try {
			await copyTextToClipboard(text)
			toast.success(t('profile.assistant.copied'))
		} catch {
			toast.error(t('profile.assistant.copyError'))
		}
	}

	return (
		<div className='settings-card'>
			<h2 className='settings-card-title'>{t('profile.assistant.title')}</h2>
			<p className='settings-card-description'>{t('profile.assistant.desc')}</p>

			{created && (
				<div className='access-new-key' role='status'>
					<p>
						<strong>{t('profile.assistant.keyOnce')}</strong>
					</p>
					<code className='access-code'>{created.key}</code>
					<button
						type='button'
						className='btn btn-primary btn-sm'
						onClick={() => copy(created.key)}>
						{t('profile.assistant.copyKey')}
					</button>
					<p>{t('profile.assistant.howTo')}</p>
					<code className='access-code'>{address}</code>
					<button
						type='button'
						className='btn btn-secondary btn-sm'
						onClick={() => copy(address)}>
						{t('profile.assistant.copyAddress')}
					</button>
				</div>
			)}

			{failed && (
				<p role='alert'>
					{t('profile.assistant.loadError')}{' '}
					<button type='button' className='btn btn-secondary btn-sm' onClick={load}>
						{t('retry')}
					</button>
				</p>
			)}
			{!failed && !keys && <p>{t('loading')}</p>}
			{keys && keys.length > 0 && (
				<ul className='access-list'>
					{keys.map((key) => (
						<li key={key.id} className='access-list__item'>
							<div className='access-list__info'>
								<strong>{key.name}</strong>
								<span className='access-list__detail'>
									{t(key.canWrite ? 'profile.assistant.canEdit' : 'profile.assistant.readOnly')}
									{' · '}
									{key.lastUsedAt
										? t('profile.assistant.lastUsed', {
												date: new Date(key.lastUsedAt).toLocaleString(i18n.language),
											})
										: t('profile.assistant.neverUsed')}
								</span>
							</div>
							<button
								type='button'
								className='btn btn-secondary btn-sm'
								disabled={busy}
								onClick={() => remove(key)}>
								{t('profile.assistant.remove')}
							</button>
						</li>
					))}
				</ul>
			)}

			<form className='macros-form' onSubmit={create}>
				<div className='form-group'>
					<label className='form-label' htmlFor='assistant-name'>
						{t('profile.assistant.name')}
					</label>
					<input
						id='assistant-name'
						type='text'
						className='form-input'
						value={name}
						maxLength={60}
						onChange={(event) => setName(event.target.value)}
						placeholder={t('profile.assistant.namePlaceholder')}
						autoComplete='off'
						required
					/>
				</div>
				<label className='toggle-label'>
					<input
						type='checkbox'
						checked={canWrite}
						onChange={(event) => setCanWrite(event.target.checked)}
					/>
					<span>{t('profile.assistant.allowEdit')}</span>
				</label>
				<div className='macros-actions'>
					<button type='submit' className='btn btn-primary' disabled={busy || !name.trim()}>
						{t('profile.assistant.create')}
					</button>
				</div>
			</form>
		</div>
	)
}
