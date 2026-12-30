import './ItemCard.scss'

import { CSSProperties, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
	HiHeart,
	HiOutlineArrowDownTray,
	HiOutlineEye,
	HiOutlineGlobeAlt,
	HiOutlineHeart,
	HiOutlineLockClosed,
	HiOutlineSquare2Stack,
} from 'react-icons/hi2'
import { Link } from 'react-router-dom'

import { CalendarAddIcon, DeleteIcon, EditIcon, HideIcon } from '@/components/shared/icons'
import { thumbnail } from '@/utils/thumbnail'

export interface ItemCardData {
	id: number
	title: string
	description?: string | null
	imageUrl?: string | null
	userId: number
	caloriesPerServing?: number | null
	cookTimeMinutes?: number | null
	difficulty?: string | null
	servings?: number | null
	tags?: { id: number; name: string; color?: string | null }[]
	type: 'recipe' | 'dish'
	isPublic?: boolean
	authorName?: string | null
}

interface ItemCardProps {
	item: ItemCardData
	currentUserId: number
	onDelete: (id: number) => void
	onAddToWeek: () => void
	onDownloadPdf?: () => void
	editPath: string
	detailPath?: string
	isSelected?: boolean
	onSelect?: () => void
	onHide?: () => void
	onUnhide?: () => void
	onFavorite?: () => void
	onFork?: () => void
	isFavorite?: boolean
	canEdit?: boolean
	canDelete?: boolean
	managementLabel?: string
	variant?: 'minimal' | 'visual'
}

export function ItemCard({
	item,
	currentUserId,
	onDelete,
	onAddToWeek,
	onDownloadPdf,
	editPath,
	detailPath,
	isSelected,
	onSelect,
	onHide,
	onUnhide,
	onFavorite,
	onFork,
	isFavorite,
	canEdit,
	canDelete,
	managementLabel,
	variant = 'visual',
}: ItemCardProps) {
	const { t } = useTranslation()
	const isOwner = item.userId === currentUserId
	const linkPath = detailPath || editPath
	const [imageFailed, setImageFailed] = useState(false)
	const hasImage = Boolean(item.imageUrl) && !imageFailed
	const visibilityState =
		item.isPublic === true ? 'public' : item.isPublic === false ? 'private' : 'unknown'

	const metaChips: string[] = []
	if (item.caloriesPerServing != null)
		metaChips.push(t('recipes.kcalPerServing', { kcal: item.caloriesPerServing }))
	if (item.cookTimeMinutes != null)
		metaChips.push(`${item.cookTimeMinutes} ${t('recipes.minuteShort')}`)
	if (item.difficulty) {
		const key = `recipes.difficulty${item.difficulty.charAt(0).toUpperCase() + item.difficulty.slice(1).toLowerCase()}`
		metaChips.push(t(key, item.difficulty))
	}

	return (
		<article
			className={`item-card item-card--${variant} ${item.type === 'dish' ? 'item-card--dish' : ''}${isSelected ? ' item-card--selected' : ''}${managementLabel ? ' item-card--managed' : ''}`}>
			{managementLabel && <span className='item-card-management'>{managementLabel}</span>}
			{/* Checkbox de selección — esquina superior derecha */}
			{onSelect && (
				<button
					className={`item-card-select${isSelected ? ' item-card-select--active' : ''}`}
					onClick={(e) => {
						e.preventDefault()
						e.stopPropagation()
						onSelect()
					}}
					aria-label={isSelected ? t('recipes.deselectRecipe') : t('recipes.selectRecipe')}
					aria-pressed={isSelected}>
					{isSelected ? '✓' : ''}
				</button>
			)}
			<Link to={linkPath} className='item-card-clickable' tabIndex={0}>
				<div className={`item-card-media${hasImage ? '' : ' item-card-media--empty'}`}>
					{hasImage ? (
						<img src={thumbnail(item.imageUrl!, 640)} loading='lazy' decoding='async' alt='' onError={() => setImageFailed(true)} />
					) : (
						<span className='item-card-placeholder' aria-hidden='true'>
							{item.title.trim().charAt(0).toUpperCase() || 'M'}
						</span>
					)}
					{variant === 'visual' && !isOwner && (
						<span className='item-card-owner' title={item.authorName || `#${item.userId}`}>
							{(item.authorName || '?').trim().charAt(0).toUpperCase()}
						</span>
					)}
					<span
						className={`item-card-visibility item-card-visibility--${visibilityState}`}
						title={
							visibilityState === 'unknown' ? t('recipes.visibilityUnknown') : t(visibilityState)
						}>
						{visibilityState === 'public' ? (
							<HiOutlineGlobeAlt aria-hidden='true' />
						) : visibilityState === 'private' ? (
							<HiOutlineLockClosed aria-hidden='true' />
						) : (
							<span aria-hidden='true'>?</span>
						)}
						<span className='item-card-visibility__label'>
							{visibilityState === 'unknown' ? t('recipes.visibilityUnknown') : t(visibilityState)}
						</span>
					</span>
				</div>
				<div className='item-card-content'>
					<h3 className='item-card-title'>{item.title}</h3>
					{metaChips.length > 0 && <p className='item-card-meta'>{metaChips.join(' · ')}</p>}
					{item.tags && item.tags.length > 0 && (
						<div className='item-card-tags'>
							{item.tags.slice(0, 2).map((tag) => (
								<span
									key={tag.id}
									className='item-card-tag'
									style={{ '--tag-color': tag.color || 'var(--border-strong)' } as CSSProperties}>
									<span className='item-card-tag-dot' aria-hidden='true' />
									{tag.name}
								</span>
							))}
							{item.tags.length > 2 && (
								<span className='item-card-tag'>+{item.tags.length - 2}</span>
							)}
						</div>
					)}
				</div>
			</Link>

			{/* Acciones rápidas (hover) */}
			<div className='item-card-bottom-bar'>
				<div className='item-card-quick-actions'>
					{onFavorite && (
						<button
							className={`item-card-action-btn${isFavorite ? ' item-card-action-btn--active' : ''}`}
							onClick={onFavorite}
							aria-pressed={isFavorite}
							aria-label={isFavorite ? t('recipes.removeFavorite') : t('recipes.addFavorite')}
							title={isFavorite ? t('recipes.removeFavorite') : t('recipes.addFavorite')}>
							{isFavorite ? <HiHeart size={15} aria-hidden='true' /> : <HiOutlineHeart size={15} aria-hidden='true' />}
						</button>
					)}
					{onFork && (
						<button
							className='item-card-action-btn'
							onClick={onFork}
							aria-label={t('recipes.adaptRecipe')}
							title={t('recipes.adaptRecipe')}>
							<HiOutlineSquare2Stack size={15} aria-hidden='true' />
						</button>
					)}
					<button
						className='item-card-action-btn'
						onClick={onAddToWeek}
						aria-label={t('recipes.addToWeekBtn')}
						title={t('recipes.addToWeekBtn')}>
						<CalendarAddIcon size={14} aria-hidden='true' />
					</button>
					{onDownloadPdf && (
						<button
							className='item-card-action-btn'
							onClick={onDownloadPdf}
							aria-label={t('recipes.exportRecipe')}
							title={t('recipes.exportRecipe')}>
							<HiOutlineArrowDownTray size={14} aria-hidden='true' />
						</button>
					)}
					{(isOwner || canEdit) && (
						<Link
							to={editPath}
							className='item-card-action-btn'
							aria-label={t('edit')}
							title={t('edit')}>
							<EditIcon size={14} aria-hidden='true' />
						</Link>
					)}
					{(isOwner || canDelete) && (
						<>
							<button
								className='item-card-action-btn item-card-action-btn--danger'
								onClick={() => onDelete(item.id)}
								aria-label={t('delete')}
								title={t('delete')}>
								<DeleteIcon size={14} aria-hidden='true' />
							</button>
						</>
					)}
					{!isOwner && item.isPublic && onHide && (
						<button
							className='item-card-action-btn'
							onClick={onHide}
							aria-label={t('recipes.hide')}
							title={t('recipes.hide')}>
							<HideIcon size={14} aria-hidden='true' />
						</button>
					)}
					{!isOwner && item.isPublic && onUnhide && (
						<button
							className='item-card-action-btn'
							onClick={onUnhide}
							aria-label={t('recipes.unhide')}
							title={t('recipes.unhide')}>
							<HiOutlineEye size={14} aria-hidden='true' />
						</button>
					)}
				</div>
			</div>
		</article>
	)
}
