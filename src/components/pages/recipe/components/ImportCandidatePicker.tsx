import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ingredientService } from '@/services/ingredient'
import { thumbnail } from '@/utils/thumbnail'

export interface ImportCandidate {
	id: number
	name: string
	unit?: string
	status?: string
	imageUrl?: string | null
	variants?: Array<{ name: string; isDefault?: boolean; calories?: number | null }>
}

interface Props {
	candidates: ImportCandidate[]
	chosenId?: number
	onChoose: (candidate: ImportCandidate) => void
}

const PAGE = 10

const STATUS_KEYS: Record<string, string> = {
	GLOBAL: 'ingredients.filterGlobal',
	PRIVATE: 'ingredients.filterPrivate',
	PENDING: 'ingredients.filterPending',
	REJECTED: 'ingredients.filterRejected',
}

export function ImportCandidatePicker({ candidates, chosenId, onChoose }: Props) {
	const { t } = useTranslation()
	const [query, setQuery] = useState('')
	const [limit, setLimit] = useState(PAGE)
	const [attempt, setAttempt] = useState(0)
	const [search, setSearch] = useState<{
		status: 'loading' | 'error' | 'done'
		results: ImportCandidate[]
	}>({ status: 'done', results: [] })
	const trimmed = query.trim()

	useEffect(() => {
		if (!trimmed) return
		let current = true
		setSearch((previous) => ({ ...previous, status: 'loading' }))
		const timer = setTimeout(() => {
			ingredientService
				.search(trimmed, limit)
				.then((results) => current && setSearch({ status: 'done', results }))
				.catch(() => current && setSearch({ status: 'error', results: [] }))
		}, 250)
		return () => {
			current = false
			clearTimeout(timer)
		}
	}, [trimmed, limit, attempt])

	const shown = trimmed ? search.results : candidates
	const state = trimmed ? search.status : 'done'

	const details = (candidate: ImportCandidate) => {
		const main = candidate.variants?.find((variant) => variant.isDefault) ?? candidate.variants?.[0]
		return [
			candidate.unit,
			candidate.status &&
				STATUS_KEYS[candidate.status] &&
				t(STATUS_KEYS[candidate.status] as never),
			candidate.variants?.map((variant) => variant.name).join(', '),
			main?.calories != null && `${Math.round(main.calories)} kcal / 100 ${candidate.unit ?? 'g'}`,
		]
			.filter(Boolean)
			.join(' · ')
	}

	return (
		<div className='import-picker'>
			<input
				type='text'
				className='form-input'
				value={query}
				aria-label={t('recipes.importReviewSearchPlaceholder')}
				placeholder={t('recipes.importReviewSearchPlaceholder')}
				onChange={(event) => {
					setQuery(event.target.value)
					setLimit(PAGE)
				}}
			/>
			{state === 'loading' && <p role='status'>{t('recipes.importSearching')}</p>}
			{state === 'error' && (
				<div role='alert' className='import-review-empty'>
					{t('recipes.importSearchError')}{' '}
					<button
						type='button'
						className='btn btn-outline btn-sm'
						onClick={() => setAttempt((n) => n + 1)}>
						{t('recipes.importSearchRetry')}
					</button>
				</div>
			)}
			{state === 'done' && shown.length === 0 && (
				<div className='import-review-empty'>{t('recipes.importReviewNoMatches')}</div>
			)}
			<ul className='import-picker__list'>
				{(state === 'error' ? [] : shown).map((candidate) => (
					<li key={candidate.id}>
						<button
							type='button'
							className={`import-picker__option${chosenId === candidate.id ? ' active' : ''}`}
							aria-pressed={chosenId === candidate.id}
							onClick={() => onChoose(candidate)}>
							{candidate.imageUrl ? (
								<img src={thumbnail(candidate.imageUrl, 96)} alt='' loading='lazy' />
							) : (
								<span className='import-picker__no-image' aria-hidden='true' />
							)}
							<span>
								<strong>{candidate.name}</strong>
								<small>{details(candidate)}</small>
							</span>
						</button>
					</li>
				))}
			</ul>
			{trimmed && state === 'done' && shown.length >= limit && limit < 100 && (
				<button
					type='button'
					className='btn btn-outline btn-sm'
					onClick={() => setLimit(limit + PAGE)}>
					{t('recipes.importShowMore')}
				</button>
			)}
		</div>
	)
}
