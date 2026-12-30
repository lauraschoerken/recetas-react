import './ServerImagePicker.scss'

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Modal } from '@/components/shared/modal'
import { LibraryImage, mediaService } from '@/services/media'
import { thumbnail } from '@/utils/thumbnail'

export function ServerImagePicker({
	onChoose,
	onClose,
}: {
	onChoose: (url: string) => void
	onClose: () => void
}) {
	const { t } = useTranslation()
	const [query, setQuery] = useState('')
	const [page, setPage] = useState(1)
	const [items, setItems] = useState<LibraryImage[]>([])
	const [total, setTotal] = useState(0)
	const [status, setStatus] = useState<'loading' | 'error' | 'done'>('loading')
	const [attempt, setAttempt] = useState(0)

	useEffect(() => {
		let current = true
		setStatus('loading')
		mediaService
			.library(query.trim(), page)
			.then((result) => {
				if (!current) return
				setItems((previous) => (page === 1 ? result.items : [...previous, ...result.items]))
				setTotal(result.total)
				setStatus('done')
			})
			.catch(() => current && setStatus('error'))
		return () => {
			current = false
		}
	}, [query, page, attempt])

	const choose = useCallback(
		(url: string) => {
			onChoose(url)
			onClose()
		},
		[onChoose, onClose]
	)

	return (
		<Modal isOpen onClose={onClose} title={t('media.serverTitle')}>
			<p>{t('media.serverHelp')}</p>
			<input
				type='search'
				className='form-input'
				aria-label={t('search')}
				placeholder={t('search')}
				value={query}
				onChange={(event) => {
					setQuery(event.target.value)
					setPage(1)
				}}
			/>
			<ul className='server-images'>
				{items.map((item) => (
					<li key={item.url}>
						<button type='button' onClick={() => choose(item.url)}>
							<img src={thumbnail(item.url, 240)} alt='' loading='lazy' />
							<span>{item.name || t('media.serverUnused')}</span>
							<small>{t(item.mine ? 'media.serverMine' : 'media.serverHousehold')}</small>
						</button>
					</li>
				))}
			</ul>
			{status === 'loading' && <p role='status'>{t('loading')}</p>}
			{status === 'error' && (
				<p role='alert'>
					{t('media.serverError')}{' '}
					<button
						type='button'
						className='btn btn-outline btn-sm'
						onClick={() => setAttempt((n) => n + 1)}>
						{t('recipes.importSearchRetry')}
					</button>
				</p>
			)}
			{status === 'done' && items.length === 0 && <p>{t('media.serverEmpty')}</p>}
			{status === 'done' && items.length < total && (
				<button type='button' className='btn btn-outline btn-sm' onClick={() => setPage(page + 1)}>
					{t('recipes.importShowMore')}
				</button>
			)}
		</Modal>
	)
}
