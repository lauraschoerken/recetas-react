import './DataAuditPanel.scss'

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { adminService, AuditEvent, AuditRecent, RecipeFinding } from '@/services/admin'
import { useDialog } from '@/utils/dialog/DialogContext'

const ISSUES = [
	'NO_IMAGE',
	'NO_INSTRUCTIONS',
	'NO_CONTENT',
	'UNKNOWN_NUTRITION',
	'POSSIBLE_DUPLICATE',
]
type View = 'quality' | 'recent' | 'history'

export function DataAuditPanel() {
	const { t, i18n } = useTranslation()
	const { toast } = useDialog()
	const [view, setView] = useState<View>('recent')
	const [issue, setIssue] = useState('')
	const [page, setPage] = useState(1)
	const [record, setRecord] = useState<{ type: string; id: number } | null>(null)
	const [findings, setFindings] = useState<{ items: RecipeFinding[]; total: number }>()
	const [recent, setRecent] = useState<AuditRecent[]>()
	const [history, setHistory] = useState<{ items: AuditEvent[]; total: number }>()

	const load = useCallback(async () => {
		try {
			if (view === 'quality') setFindings(await adminService.recipeQuality(issue, page))
			if (view === 'recent') setRecent(await adminService.recentItems())
			if (view === 'history') setHistory(await adminService.auditHistory(record, page))
		} catch {
			toast.error(t('admin.dataAudit.error'))
		}
		// toast y t no cambian lo que se pide.
		// eslint-disable-next-line
	}, [view, issue, page, record])

	useEffect(() => {
		load()
	}, [load])

	const date = (value: string) => new Date(value).toLocaleString(i18n.language)
	const open = (next: View, target: typeof record = null) => {
		setView(next)
		setRecord(target)
		setPage(1)
	}
	const name = (type: string, id: number, label: string | null) =>
		type === 'recipe' ? (
			<Link to={`/recipes/${id}`}>{label || `#${id}`}</Link>
		) : (
			<span>{label || `#${id}`}</span>
		)
	const total = view === 'quality' ? findings?.total : view === 'history' ? history?.total : 0

	return (
		<section className='data-audit'>
			<h2>{t('admin.dataAudit.title')}</h2>
			<p>{t('admin.dataAudit.description')}</p>
			<div className='data-audit__views'>
				{(['recent', 'quality', 'history'] as const).map((item) => (
					<button
						key={item}
						type='button'
						className={`btn btn-sm ${view === item ? 'btn-primary' : 'btn-outline'}`}
						aria-pressed={view === item}
						onClick={() => open(item)}>
						{t(`admin.dataAudit.${item}`)}
					</button>
				))}
			</div>

			{view === 'quality' && (
				<>
					<select
						className='form-input'
						aria-label={t('admin.dataAudit.issue')}
						value={issue}
						onChange={(event) => {
							setIssue(event.target.value)
							setPage(1)
						}}>
						<option value=''>{t('admin.dataAudit.anyIssue')}</option>
						{ISSUES.map((code) => (
							<option key={code} value={code}>
								{t(`admin.dataAudit.rule.${code}` as never)}
							</option>
						))}
					</select>
					<ul>
						{findings?.items.map((item) => (
							<li key={item.id}>
								{name('recipe', item.id, item.title)}
								{item.issues.map((code) => (
									<button
										key={code}
										type='button'
										className='data-audit__issue'
										title={t('admin.dataAudit.dismiss')}
										onClick={() =>
											adminService
												.dismissFinding('recipe', item.id, code)
												.then(load)
												.catch(() => toast.error(t('admin.dataAudit.error')))
										}>
										{t(`admin.dataAudit.rule.${code}` as never)} ×
									</button>
								))}
							</li>
						))}
					</ul>
				</>
			)}

			{view === 'recent' && (
				<ul>
					{recent?.map((item) => (
						<li key={`${item.type}-${item.id}`}>
							{name(item.type, item.id, item.name)}
							<small>
								{t(`admin.dataAudit.type.${item.type}`)} ·{' '}
								{item.creatorName ?? t('admin.dataAudit.unknown')} ·{' '}
								{t(`admin.dataAudit.status.${item.status}` as never)} · {date(item.createdAt)}
							</small>
							<button
								type='button'
								className='btn btn-outline btn-sm'
								onClick={() => open('history', { type: item.type, id: item.id })}>
								{t('admin.dataAudit.history')}
							</button>
						</li>
					))}
				</ul>
			)}

			{view === 'history' && (
				<ul>
					{history?.items.map((event) => (
						<li key={event.id}>
							{name(event.entityType, event.entityId, event.label)}
							<small>
								{t(`admin.dataAudit.action.${event.action}`)} ·{' '}
								{event.actorName ?? t('admin.dataAudit.unknown')} · {date(event.createdAt)}
								{event.fields.length > 0 && ` · ${event.fields.join(', ')}`}
							</small>
						</li>
					))}
				</ul>
			)}

			{!!total && total > 30 && (
				<div className='data-audit__views'>
					<button
						type='button'
						className='btn btn-outline btn-sm'
						disabled={page === 1}
						onClick={() => setPage(page - 1)}>
						‹
					</button>
					<span>
						{page} / {Math.ceil(total / 30)}
					</span>
					<button
						type='button'
						className='btn btn-outline btn-sm'
						disabled={page * 30 >= total}
						onClick={() => setPage(page + 1)}>
						›
					</button>
				</div>
			)}
		</section>
	)
}
