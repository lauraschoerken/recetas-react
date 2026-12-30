import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Modal } from '@/components/shared/modal'
import { authService } from '@/services/auth'
import { ingredientService } from '@/services/ingredient'
import { countResults } from '@/utils/bulkResults'
import { useDialog } from '@/utils/dialog/DialogContext'

export function ProposeManyModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
	const { t } = useTranslation()
	const { toast } = useDialog()
	const [items, setItems] = useState<Array<{ id: number; name: string }> | null>(null)
	const [selected, setSelected] = useState<Set<number>>(new Set())
	const [sending, setSending] = useState(false)

	useEffect(() => {
		const me = authService.getUser()?.id
		ingredientService
			.getAll()
			.then((all) =>
				setItems(all.filter((item) => item.status === 'PRIVATE' && item.createdByUserId === me))
			)
			.catch(() => {
				toast.error(t('ingredients.proposeManyError'))
				onClose()
			})
		// Se carga una vez al abrir.
		// eslint-disable-next-line
	}, [])

	const toggle = (id: number) =>
		setSelected((previous) => {
			const next = new Set(previous)
			if (!next.delete(id)) next.add(id)
			return next
		})

	const send = async () => {
		setSending(true)
		try {
			const { results } = await ingredientService.proposeMany([...selected])
			const { changed, unchanged, failed } = countResults(results)
			toast[failed ? 'error' : 'success'](
				t('ingredients.proposeManyResult', { changed, unchanged, failed })
			)
			onDone()
		} catch {
			toast.error(t('ingredients.proposeManyError'))
			setSending(false)
		}
	}

	return (
		<Modal isOpen onClose={onClose} title={t('ingredients.proposeMany')}>
			<p>{t('ingredients.proposeManyHelp')}</p>
			{items?.length === 0 && <p>{t('ingredients.proposeManyEmpty')}</p>}
			<ul className='propose-many-list'>
				{items?.map((item) => (
					<li key={item.id}>
						<label>
							<input
								type='checkbox'
								checked={selected.has(item.id)}
								onChange={() => toggle(item.id)}
							/>{' '}
							{item.name}
						</label>
					</li>
				))}
			</ul>
			<button
				type='button'
				className='btn btn-primary'
				disabled={sending || selected.size === 0 || selected.size > 100}
				onClick={send}>
				{t('ingredients.proposeManySend', { count: selected.size })}
			</button>
		</Modal>
	)
}
