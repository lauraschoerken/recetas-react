import './AdminContainer.scss'

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { IngredientFormModal } from '@/components/pages/ingredient/containers/IngredientFormModal'
import { adminService, AdminUser, PendingIngredient, Proposal } from '@/services/admin'
import { backupService } from '@/services/backup'
import { useDialog } from '@/utils/dialog/DialogContext'
import { thumbnail } from '@/utils/thumbnail'

import { CreateUserModal } from '../components/CreateUserModal'
import { UserAccessModal } from '../components/UserAccessModal'
import { InstanceBackupPanel } from '../components/InstanceBackupPanel'
import { DataAuditPanel } from '../components/DataAuditPanel'
import { ExternalImagesPanel } from '../components/ExternalImagesPanel'
import { ExternalIngredientImportPanel } from './ExternalIngredientImportPanel'
import { IngredientAuditPanel } from './IngredientAuditPanel'
import { SupermarketPricesPanel } from './SupermarketPricesPanel'

type Tab =
	| 'users'
	| 'externalIngredients'
	| 'supermarketPrices'
	| 'media'
	| 'audit'
	| 'pendingIngredients'
	| 'proposals'
	| 'backup'

export function AdminContainer() {
	const { t } = useTranslation()
	const { toast, confirm } = useDialog()
	const [tab, setTab] = useState<Tab>('users')
	const [users, setUsers] = useState<AdminUser[]>([])
	const [accessUser, setAccessUser] = useState<AdminUser | null>(null)
	const [creatingUser, setCreatingUser] = useState(false)
	const [pendingIngredients, setPendingIngredients] = useState<PendingIngredient[]>([])
	const [proposals, setProposals] = useState<Proposal[]>([])
	const [loading, setLoading] = useState(false)
	const [search, setSearch] = useState('')
	const [adminNotes, setAdminNotes] = useState<Record<number, string>>({})
	const [pendingAction, setPendingAction] = useState<string | null>(null)
	const [mediaSyncResult, setMediaSyncResult] = useState<Awaited<
		ReturnType<typeof adminService.syncMedia>
	> | null>(null)
	const [selectedIngredient, setSelectedIngredient] = useState<PendingIngredient | null>(null)
	const [exportingGlobal, setExportingGlobal] = useState(false)
	const [importingGlobal, setImportingGlobal] = useState(false)
	const [adminImportMode, setAdminImportMode] = useState<'overwrite' | 'keep' | 'review'>('keep')
	const [adminImportResult, setAdminImportResult] = useState<Record<
		string,
		{ created: number; skipped: number; updated: number }
	> | null>(null)

	useEffect(() => {
		loadData()
	}, [tab])

	const loadData = async () => {
		setLoading(true)
		try {
			const [pendingData, proposalData] = await Promise.all([
				adminService.getPendingIngredients(),
				adminService.getPendingProposals(),
			])
			setPendingIngredients(pendingData)
			setProposals(proposalData)
			if (tab === 'users') {
				const res = await adminService.getUsers({ search: search || undefined })
				setUsers(res.data)
			}
		} catch {
			toast.error(t('admin.loadError'))
		} finally {
			setLoading(false)
		}
	}

	const handleRoleChange = async (user: AdminUser) => {
		const newRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN'
		const msg =
			newRole === 'ADMIN'
				? t('admin.confirmMakeAdmin', { name: user.name })
				: t('admin.confirmMakeUser', { name: user.name })
		const ok = await confirm({ title: t('confirm'), message: msg })
		if (!ok) return
		try {
			const updated = await adminService.setRole(user.id, newRole)
			setUsers((prev) => prev.map((u) => (u.id === updated.id ? { ...u, role: updated.role } : u)))
			toast.success(t('admin.roleChanged'))
		} catch {
			toast.error(t('admin.roleChangeError'))
		}
	}

	const handleDeleteUser = async (user: AdminUser) => {
		const ok = await confirm({
			title: t('admin.deleteUser'),
			message: t('admin.confirmDeleteUser', { name: user.name }),
		})
		if (!ok) return
		try {
			await adminService.deleteUser(user.id)
			setUsers((prev) => prev.filter((u) => u.id !== user.id))
			toast.success(t('admin.userDeleted'))
		} catch {
			toast.error(t('admin.deleteUserError'))
		}
	}

	const handleMediaSync = async () => {
		const accepted = await confirm({
			title: t('admin.media.confirmTitle'),
			message: t('admin.media.confirmMessage'),
		})
		if (!accepted) return
		setPendingAction('media-sync')
		try {
			const result = await adminService.syncMedia()
			setMediaSyncResult(result)
			toast.success(t('admin.media.completed', { count: result.localized }))
		} catch (error) {
			toast.error(error instanceof Error ? error.message : t('admin.media.error'))
		} finally {
			setPendingAction(null)
		}
	}

	const handleApproveIngredient = async (ing: PendingIngredient) => {
		const accepted = await confirm({
			title: t('admin.approveIngredientTitle'),
			message: t('admin.approveIngredientConfirm', { name: ing.name }),
			confirmText: t('admin.approve'),
		})
		if (!accepted) return
		setPendingAction(`ingredient-${ing.id}`)
		try {
			await adminService.approveIngredient(ing.id)
			setPendingIngredients((prev) => prev.filter((i) => i.id !== ing.id))
			toast.success(t('admin.approved'))
		} catch {
			toast.error(t('admin.reviewError'))
		} finally {
			setPendingAction(null)
		}
	}

	const handleRejectIngredient = async (ing: PendingIngredient) => {
		const accepted = await confirm({
			title: t('admin.rejectIngredientTitle'),
			message: t('admin.rejectIngredientConfirm', { name: ing.name }),
			confirmText: t('admin.reject'),
			type: 'danger',
		})
		if (!accepted) return
		setPendingAction(`ingredient-${ing.id}`)
		try {
			await adminService.rejectIngredient(ing.id)
			setPendingIngredients((prev) => prev.filter((i) => i.id !== ing.id))
			toast.success(t('admin.rejected'))
		} catch {
			toast.error(t('admin.reviewError'))
		} finally {
			setPendingAction(null)
		}
	}

	const handleReviewProposal = async (proposal: Proposal, status: 'ACCEPTED' | 'REJECTED') => {
		const accepted = await confirm({
			title:
				status === 'ACCEPTED' ? t('admin.approveProposalTitle') : t('admin.rejectProposalTitle'),
			message: t('admin.reviewProposalConfirm', {
				name: proposal.ingredient.name,
				action: status === 'ACCEPTED' ? t('admin.approve') : t('admin.reject'),
			}),
			confirmText: status === 'ACCEPTED' ? t('admin.approve') : t('admin.reject'),
			type: status === 'ACCEPTED' ? 'info' : 'danger',
		})
		if (!accepted) return
		setPendingAction(`proposal-${proposal.id}`)
		try {
			await adminService.reviewProposal(proposal.id, status, adminNotes[proposal.id])
			setProposals((prev) => prev.filter((p) => p.id !== proposal.id))
			toast.success(status === 'ACCEPTED' ? t('admin.approved') : t('admin.rejected'))
		} catch {
			toast.error(t('admin.reviewError'))
		} finally {
			setPendingAction(null)
		}
	}

	const handleSearch = (e: React.FormEvent) => {
		e.preventDefault()
		loadData()
	}

	const handleDownloadGlobalBackup = async () => {
		setExportingGlobal(true)
		try {
			await backupService.downloadAdminBackupJson()
		} finally {
			setExportingGlobal(false)
		}
	}

	const handleImportGlobalBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0]
		if (!file) return
		e.target.value = ''
		const accepted = await confirm({
			title: t('admin.backup.importConfirmTitle'),
			message: t('admin.backup.importConfirm', { file: file.name }),
			confirmText: t('admin.backup.importBtn'),
			type: 'danger',
		})
		if (!accepted) return
		setImportingGlobal(true)
		setAdminImportResult(null)
		try {
			const result = await backupService.importAdminBackupFile(file, adminImportMode)
			setAdminImportResult(result.results)
			toast.success(
				t(adminImportMode === 'review' ? 'settings.importReviewed' : 'admin.backup.importSuccess')
			)
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : t('admin.backup.importError'))
		} finally {
			setImportingGlobal(false)
		}
	}

	return (
		<div className='admin-container container'>
			<header className='admin-container__hero'>
				<div>
					<span className='admin-container__eyebrow'>{t('admin.eyebrow')}</span>
					<h1 className='admin-container__title'>{t('admin.title')}</h1>
					<p>{t('admin.subtitle')}</p>
				</div>
				<div className='admin-container__queue-summary' aria-label={t('admin.pendingSummary')}>
					<div>
						<strong>{pendingIngredients.length}</strong>
						<span>{t('admin.pendingIngredients')}</span>
					</div>
					<div>
						<strong>{proposals.length}</strong>
						<span>{t('admin.proposals')}</span>
					</div>
				</div>
			</header>

			<div className='admin-container__tabs' role='tablist' aria-label={t('admin.sections')}>
				{(
					[
						'users',
						'externalIngredients',
						'supermarketPrices',
						'media',
						'audit',
						'pendingIngredients',
						'proposals',
						'backup',
					] as Tab[]
				).map((t2) => (
					<button
						key={t2}
						className={`admin-container__tab${tab === t2 ? ' admin-container__tab--active' : ''}`}
						role='tab'
						aria-selected={tab === t2}
						aria-controls={`admin-panel-${t2}`}
						id={`admin-tab-${t2}`}
						onClick={() => setTab(t2)}>
						{t(`admin.tabs.${t2}`)}
						{t2 === 'pendingIngredients' && pendingIngredients.length > 0 && (
							<span className='admin-container__badge'>{pendingIngredients.length}</span>
						)}
						{t2 === 'proposals' && proposals.length > 0 && (
							<span className='admin-container__badge'>{proposals.length}</span>
						)}
					</button>
				))}
			</div>

			{loading ? (
				<div className='admin-container__loading' role='status'>
					<span aria-hidden='true' />
					{t('loading')}
				</div>
			) : (
				<>
					{/* TAB: USERS */}
					{tab === 'users' && (
						<section
							className='admin-container__section'
							id='admin-panel-users'
							role='tabpanel'
							aria-labelledby='admin-tab-users'>
							<div className='admin-container__section-header'>
								<div>
									<h2>{t('admin.tabs.users')}</h2>
									<p className='admin-container__desc'>{t('admin.usersDesc')}</p>
								</div>
								<span className='admin-container__count'>{users.length}</span>
							</div>
							<form className='admin-container__search-form' onSubmit={handleSearch}>
								<input
									type='text'
									placeholder={t('admin.searchUsers')}
									value={search}
									onChange={(e) => setSearch(e.target.value)}
									className='admin-container__search-input'
								/>
								<button type='submit' className='btn btn--secondary'>
									{t('search')}
								</button>
								<button
									type='button'
									className='btn btn--primary'
									onClick={() => setCreatingUser(true)}>
									{t('admin.createUser')}
								</button>
							</form>
							{users.length === 0 ? (
								<p className='admin-container__empty'>{t('admin.noData')}</p>
							) : (
								<div className='admin-container__table-wrap'>
									<table className='admin-container__table'>
										<thead>
											<tr>
												<th>ID</th>
												<th>{t('auth.name')}</th>
												<th>{t('auth.username')}</th>
												<th>{t('auth.email')}</th>
												<th>{t('admin.status')}</th>
												<th>{t('admin.joinedAt')}</th>
												<th></th>
											</tr>
										</thead>
										<tbody>
											{users.map((user) => (
												<tr key={user.id}>
													<td>{user.id}</td>
													<td>{user.name}</td>
													<td>{user.username || '—'}</td>
													<td>{user.email}</td>
													<td>
														<span
															className={`admin-container__role admin-container__role--${user.role.toLowerCase()}`}>
															{user.role === 'ADMIN' ? t('admin.roleAdmin') : t('admin.roleUser')}
														</span>
													</td>
													<td>{new Date(user.createdAt).toLocaleDateString()}</td>
													<td>
														<div className='admin-container__actions'>
															<button
																type='button'
																className='btn btn--secondary btn--sm'
																onClick={() => setAccessUser(user)}>
																{t('admin.access')}
															</button>
															<button
																type='button'
																className='btn btn--secondary btn--sm'
																onClick={() => handleRoleChange(user)}>
																{user.role === 'ADMIN' ? t('admin.makeUser') : t('admin.makeAdmin')}
															</button>
															<button
																type='button'
																className='btn btn--danger btn--sm'
																onClick={() => handleDeleteUser(user)}>
																{t('delete')}
															</button>
														</div>
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							)}
						</section>
					)}

					{tab === 'audit' && (
						<div id='admin-panel-audit' role='tabpanel' aria-labelledby='admin-tab-audit'>
							<DataAuditPanel />
							<IngredientAuditPanel />
						</div>
					)}

					{creatingUser && (
						<CreateUserModal
							onClose={() => setCreatingUser(false)}
							onCreated={(user) => {
								setUsers((prev) => [...prev, user])
								setCreatingUser(false)
							}}
						/>
					)}

					{accessUser && (
						<UserAccessModal
							user={accessUser}
							onClose={() => setAccessUser(null)}
							onSaved={(updated) => {
								setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
								setAccessUser(null)
							}}
						/>
					)}

					{tab === 'externalIngredients' && <ExternalIngredientImportPanel />}

					{tab === 'supermarketPrices' && <SupermarketPricesPanel />}

					{tab === 'media' && (
						<section
							className='admin-container__section'
							id='admin-panel-media'
							role='tabpanel'
							aria-labelledby='admin-tab-media'>
							<div className='admin-container__section-header'>
								<div>
									<h2>{t('admin.media.title')}</h2>
									<p className='admin-container__desc'>{t('admin.media.description')}</p>
								</div>
								<button
									className='btn btn--primary'
									onClick={handleMediaSync}
									disabled={pendingAction === 'media-sync'}>
									{pendingAction === 'media-sync'
										? t('admin.media.syncing')
										: t('admin.media.sync')}
								</button>
							</div>
							<ExternalImagesPanel />
							{mediaSyncResult && (
								<div className='admin-container__media-result'>
									<p>
										{t('admin.media.summary', {
											checked: mediaSyncResult.checked,
											localized: mediaSyncResult.localized,
											skipped: mediaSyncResult.skipped,
										})}
									</p>
									{mediaSyncResult.failed.length > 0 && (
										<details>
											<summary>
												{t('admin.media.failures', { count: mediaSyncResult.failed.length })}
											</summary>
											<ul>
												{mediaSyncResult.failed.map((failure) => (
													<li key={`${failure.type}-${failure.id}`}>
														{failure.type} #{failure.id}: {failure.error}
													</li>
												))}
											</ul>
										</details>
									)}
								</div>
							)}
						</section>
					)}

					{/* TAB: PENDING INGREDIENTS */}
					{tab === 'pendingIngredients' && (
						<section
							className='admin-container__section'
							id='admin-panel-pendingIngredients'
							role='tabpanel'
							aria-labelledby='admin-tab-pendingIngredients'>
							<div className='admin-container__section-header'>
								<div>
									<h2>{t('admin.tabs.pendingIngredients')}</h2>
									<p className='admin-container__desc'>{t('admin.pendingIngredientsDesc')}</p>
								</div>
								<span className='admin-container__count'>{pendingIngredients.length}</span>
							</div>
							{pendingIngredients.length === 0 ? (
								<p className='admin-container__empty'>{t('admin.noData')}</p>
							) : (
								<div className='admin-container__ing-list'>
									{pendingIngredients.map((ing) => (
										<div key={ing.id} className='admin-container__ing-row'>
											{ing.imageUrl ? (
												<img
													src={thumbnail(ing.imageUrl, 160)} loading='lazy' decoding='async'
													alt={ing.name}
													className='admin-container__ing-thumb'
												/>
											) : (
												<div className='admin-container__ing-thumb admin-container__ing-thumb--placeholder' />
											)}
											<div className='admin-container__ing-info'>
												<button
													className='admin-container__ing-name'
													onClick={() => setSelectedIngredient(ing)}>
													{ing.name}
												</button>
												<div className='admin-container__ing-meta'>
													<span className='admin-container__pill admin-container__pill--unit'>
														{ing.unit}
													</span>
													{ing.defaultLocation && (
														<span className='admin-container__pill admin-container__pill--location'>
															{ing.defaultLocation}
														</span>
													)}
													{ing.variants.length > 0 && (
														<span className='admin-container__ing-variants'>
															{ing.variants.map((v) => v.name).join(', ')}
														</span>
													)}
												</div>
												{ing.createdBy && (
													<span className='admin-container__card-by'>
														{t('admin.proposedBy')}: {ing.createdBy.name}{' '}
														<span className='admin-container__card-email'>
															({ing.createdBy.email})
														</span>
													</span>
												)}
											</div>
											<div className='admin-container__ing-actions'>
												<button
													className='btn btn--secondary btn--sm'
													onClick={() => setSelectedIngredient(ing)}>
													{t('admin.viewDetail')}
												</button>
												<button
													className='btn btn--primary btn--sm'
													disabled={pendingAction === `ingredient-${ing.id}`}
													onClick={() => handleApproveIngredient(ing)}>
													{t('admin.approve')}
												</button>
												<button
													className='btn btn--danger btn--sm'
													disabled={pendingAction === `ingredient-${ing.id}`}
													onClick={() => handleRejectIngredient(ing)}>
													{t('admin.reject')}
												</button>
											</div>
										</div>
									))}
								</div>
							)}
						</section>
					)}

					{/* TAB: PROPOSALS */}
					{tab === 'proposals' && (
						<section
							className='admin-container__section'
							id='admin-panel-proposals'
							role='tabpanel'
							aria-labelledby='admin-tab-proposals'>
							<div className='admin-container__section-header'>
								<div>
									<h2>{t('admin.tabs.proposals')}</h2>
									<p className='admin-container__desc'>{t('admin.proposalsDesc')}</p>
								</div>
								<span className='admin-container__count'>{proposals.length}</span>
							</div>
							{proposals.length === 0 ? (
								<p className='admin-container__empty'>{t('admin.noData')}</p>
							) : (
								<div className='admin-container__cards'>
									{proposals.map((proposal) => {
										const isNewConv = proposal.type === 'NEW_CONVERSION'
										const proposedConv =
											isNewConv &&
											proposal.proposedValue &&
											typeof proposal.proposedValue === 'object'
												? (proposal.proposedValue as {
														unit?: string
														unitName?: string
														gramsEquivalent?: number
														gramsPerUnit?: number
													})
												: null
										return (
											<div
												key={proposal.id}
												className='admin-container__card admin-container__card--rich'>
												{/* Cabecera: info + nota + botones */}
												<div className='admin-container__card-top'>
													<div className='admin-container__card-title-block'>
														<div className='admin-container__card-pills'>
															<span className='admin-container__pill admin-container__pill--type'>
																{isNewConv
																	? t('admin.typeNewConversion')
																	: t('admin.typeEditField')}
															</span>
														</div>
														<h3 className='admin-container__card-name'>
															{proposal.ingredient.name}
														</h3>
														<span className='admin-container__card-by'>
															{t('admin.proposedBy')}: {proposal.proposedBy.name}{' '}
															<span className='admin-container__card-email'>
																({proposal.proposedBy.email})
															</span>
														</span>
													</div>
													<div className='admin-container__card-actions'>
														<input
															type='text'
															placeholder={t('admin.adminNote')}
															value={adminNotes[proposal.id] ?? ''}
															onChange={(e) =>
																setAdminNotes((prev) => ({
																	...prev,
																	[proposal.id]: e.target.value,
																}))
															}
															className='admin-container__note-input'
														/>
														<button
															className='btn btn--primary btn--sm'
															disabled={pendingAction === `proposal-${proposal.id}`}
															onClick={() => handleReviewProposal(proposal, 'ACCEPTED')}>
															{t('admin.approve')}
														</button>
														<button
															className='btn btn--danger btn--sm'
															disabled={pendingAction === `proposal-${proposal.id}`}
															onClick={() => handleReviewProposal(proposal, 'REJECTED')}>
															{t('admin.reject')}
														</button>
													</div>
												</div>

												{/* Detalle del cambio — ancho completo */}
												<div className='admin-container__card-section'>
													<span className='admin-container__card-section-label'>
														{t('admin.proposalDetail')}
													</span>
													{isNewConv && proposedConv ? (
														<div className='admin-container__proposal-conv'>
															<span className='admin-container__conversion admin-container__conversion--proposed'>
																1 {proposedConv.unit ?? proposedConv.unitName} ={' '}
																{proposedConv.gramsEquivalent ?? proposedConv.gramsPerUnit}g
															</span>
														</div>
													) : (
														<div className='admin-container__proposal-field'>
															{proposal.fieldName && (
																<span className='admin-container__proposal-row'>
																	<strong>{t('admin.field')}:</strong> {proposal.fieldName}
																</span>
															)}
															{proposal.currentValue != null && (
																<span className='admin-container__proposal-row'>
																	<strong>{t('admin.currentValue')}:</strong>{' '}
																	<span className='admin-container__value admin-container__value--old'>
																		{String(proposal.currentValue)}
																	</span>
																</span>
															)}
															<span className='admin-container__proposal-row'>
																<strong>{t('admin.proposedValue')}:</strong>{' '}
																<span className='admin-container__value admin-container__value--new'>
																	{typeof proposal.proposedValue === 'object'
																		? JSON.stringify(proposal.proposedValue)
																		: String(proposal.proposedValue ?? '')}
																</span>
															</span>
														</div>
													)}
												</div>
											</div>
										)
									})}
								</div>
							)}
						</section>
					)}

					{tab === 'backup' && <InstanceBackupPanel />}

					{tab === 'backup' && (
						<section
							className='admin-container__section'
							id='admin-panel-backup'
							role='tabpanel'
							aria-labelledby='admin-tab-backup'>
							<div className='admin-container__section-header'>
								<div>
									<h2>{t('admin.backup.title')}</h2>
									<p className='admin-container__desc'>{t('admin.backup.desc')}</p>
								</div>
							</div>

							<div className='backup-actions'>
								<button
									className='btn btn--primary'
									onClick={handleDownloadGlobalBackup}
									disabled={exportingGlobal}>
									{exportingGlobal ? t('admin.backup.downloading') : t('admin.backup.downloadBtn')}
								</button>

								<div className='backup-import'>
									<div className='form-group'>
										<label className='form-label'>{t('settings.importMode')}</label>
										<select
											className='form-input'
											value={adminImportMode}
											onChange={(e) =>
												setAdminImportMode(e.target.value as 'overwrite' | 'keep' | 'review')
											}>
											<option value='keep'>{t('settings.importKeep')}</option>
											<option value='overwrite'>{t('settings.importOverwrite')}</option>
											<option value='review'>{t('settings.importReview')}</option>
										</select>
									</div>
									<label className='btn btn--outline' style={{ cursor: 'pointer' }}>
										{importingGlobal ? t('admin.backup.importing') : t('admin.backup.importBtn')}
										<input
											type='file'
											accept='.json'
											onChange={handleImportGlobalBackup}
											style={{ display: 'none' }}
											disabled={importingGlobal}
										/>
									</label>
								</div>

								{adminImportResult && (
									<div className='admin-container__import-result'>
										<h3>{t('admin.backup.importResultTitle')}</h3>
										<table className='admin-container__result-table'>
											<thead>
												<tr>
													<th>{t('admin.backup.resultEntity')}</th>
													<th>{t('admin.backup.resultCreated')}</th>
													<th>{t('admin.backup.resultUpdated')}</th>
													<th>{t('admin.backup.resultSkipped')}</th>
												</tr>
											</thead>
											<tbody>
												{Object.entries(adminImportResult).map(([key, val]) => (
													<tr key={key}>
														<td>{key}</td>
														<td>{val.created}</td>
														<td>{val.updated}</td>
														<td>{val.skipped}</td>
													</tr>
												))}
											</tbody>
										</table>
									</div>
								)}
							</div>
						</section>
					)}
				</>
			)}

			{/* Modal de edición del ingrediente pendiente (reutiliza IngredientFormModal) */}
			<IngredientFormModal
				isOpen={!!selectedIngredient}
				onClose={() => setSelectedIngredient(null)}
				onSaved={() => {
					setSelectedIngredient(null)
					loadData()
				}}
				autoSaveOnClose
				readonlyName
				ingredient={
					selectedIngredient
						? {
								id: selectedIngredient.id,
								name: selectedIngredient.name,
								unit: selectedIngredient.unit,
								status: selectedIngredient.status,
								imageUrl: selectedIngredient.imageUrl,
								defaultLocation: selectedIngredient.defaultLocation,
								variants: selectedIngredient.variants,
								conversions: selectedIngredient.conversions.map((c) => ({
									...c,
									ingredientId: selectedIngredient.id,
								})),
							}
						: null
				}
			/>
		</div>
	)
}
