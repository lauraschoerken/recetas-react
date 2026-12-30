import './IngredientCard.scss'

import React from 'react'
import { useTranslation } from 'react-i18next'

import {
	CalendarAddIcon,
	DeleteIcon,
	DislikeIcon,
	EditIcon,
	LikeIcon,
} from '@/components/shared/icons'
import { IngredientThreshold } from '@/services/alert'
import { Ingredient, IngredientVariant } from '@/services/ingredient'
import { UserStore } from '@/services/store'
import { thumbnail } from '@/utils/thumbnail'

interface IngredientCardProps {
	ingredient: Ingredient
	thresholdData?: IngredientThreshold | null
	stores?: UserStore[]
	tags?: { id: number; name: string; color?: string | null }[]
	onUpdate: (id: number, data: { preferredUnit?: string | null }) => void
	onDelete?: (id: number) => void
	onEdit?: (ingredient: Ingredient) => void
	onConversionChange?: () => void
	onThresholdChange?: () => void
	onAddToShopping?: (ingredient: Ingredient) => void
	onAddToWeekPlan?: (ingredient: Ingredient) => void
	onToggleDislike?: (ingredient: Ingredient) => void
	isDisliked?: boolean
	// Modo compra
	shoppingMode?: boolean
	shoppingQty?: number
	onShoppingAdd?: (ingredient: Ingredient) => void
	onShoppingIncrement?: (ingredient: Ingredient) => void
	onShoppingRemove?: (ingredient: Ingredient) => void
}

export function IngredientCard({
	ingredient,
	thresholdData,
	stores = [],
	tags = [],
	onDelete,
	onEdit,
	onAddToShopping,
	onAddToWeekPlan,
	onToggleDislike,
	isDisliked = false,
	shoppingMode = false,
	shoppingQty = 0,
	onShoppingAdd,
	onShoppingIncrement,
	onShoppingRemove,
}: IngredientCardProps) {
	const { t } = useTranslation()

	const variants = ingredient.variants || []
	const defaultVariant = variants.find((v) => v.isDefault) || variants[0]

	const formatMacros = (v: IngredientVariant): string => {
		const parts: string[] = []
		if (v.calories != null) parts.push(`${v.calories} kcal`)
		if (v.protein != null) parts.push(`${v.protein}g P`)
		if (v.carbs != null) parts.push(`${v.carbs}g C`)
		if (v.fat != null) parts.push(`${v.fat}g G`)
		return parts.join(' | ')
	}

	const capitalizedName = ingredient.name.charAt(0).toUpperCase() + ingredient.name.slice(1)

	// ── Render: modo compra ──────────────────────────────────
	if (shoppingMode) {
		const isInList = shoppingQty > 0
		return (
			<div className={`ingredient-card shopping-mode${isInList ? ' is-in-list' : ''}`}>
				{/* Zona imagen */}
				<div className='shopping-img-area'>
					{ingredient.imageUrl ? (
						<img
							className='shopping-img'
							src={thumbnail(ingredient.imageUrl, 320)}
							alt={capitalizedName}
							loading='lazy'
						/>
					) : (
						<div className='shopping-img-placeholder'>
							<span className='shopping-img-initial'>{capitalizedName[0]}</span>
						</div>
					)}
					{ingredient.status === 'PRIVATE' && (
						<span
							className='card-pending-badge card-pending-badge--private'
							title={t('ingredients.privateIngredient')}>
							{t('ingredients.privateBadge')}
						</span>
					)}
					{ingredient.status === 'PENDING' && (
						<span className='card-pending-badge' title={t('ingredients.pendingReview')}>
							{t('ingredients.pendingBadge')}
						</span>
					)}
				</div>

				{/* Nombre y macros */}
				<div className='shopping-info'>
					<p className='shopping-name'>{capitalizedName}</p>
					{defaultVariant && (
						<p className='shopping-macros'>
							{formatMacros(defaultVariant) || t('ingredients.noNutrition')}
						</p>
					)}
				</div>

				{/* Acción */}
				<div className='shopping-action'>
					{isInList ? (
						<div className='shopping-controls'>
							<button
								className='shopping-ctrl-btn shopping-ctrl-btn--remove'
								onClick={() => onShoppingRemove?.(ingredient)}
								title={t('delete')}
								aria-label={t('delete')}>
								<DeleteIcon size={14} />
							</button>
							<span className='shopping-ctrl-qty'>
								{t('ingredients.inList')} <strong>{shoppingQty}</strong>{' '}
								{ingredient.preferredUnit ?? t('ingredients.inListUnit')}
							</span>
							<button
								className='shopping-ctrl-btn shopping-ctrl-btn--add'
								onClick={() => onShoppingIncrement?.(ingredient)}
								title='+'
								aria-label='+'>
								+
							</button>
						</div>
					) : (
						<button className='shopping-add-btn' onClick={() => onShoppingAdd?.(ingredient)}>
							{t('ingredients.addToShopping')}
						</button>
					)}
				</div>
			</div>
		)
	}

	// ── Render: modo normal ──────────────────────────────────
	return (
		<div className={`ingredient-card${isDisliked ? ' ingredient-card--disliked' : ''}`}>
			<div
				className='card-clickable'
				onClick={() => onEdit?.(ingredient)}
				role='button'
				tabIndex={0}
				onKeyDown={(e) => e.key === 'Enter' && onEdit?.(ingredient)}>
				{ingredient.imageUrl ? (
					<div
						className='card-cover'
						style={{ backgroundImage: `url(${thumbnail(ingredient.imageUrl, 640)})` }}>
						<div className='card-info-overlay'>
							<span className='ingredient-name is-over-image'>{capitalizedName}</span>
							<p className='card-macros is-over-image'>
								{defaultVariant
									? formatMacros(defaultVariant) || t('ingredients.noNutrition')
									: t('ingredients.noNutrition')}
							</p>
						</div>
					</div>
				) : (
					<div className='card-no-image'>
						<span className='ingredient-name'>{capitalizedName}</span>
						<p className='card-macros'>
							{defaultVariant
								? formatMacros(defaultVariant) || t('ingredients.noNutrition')
								: t('ingredients.noNutrition')}
						</p>
					</div>
				)}{' '}
				{ingredient.status === 'PRIVATE' && (
					<span
						className='card-pending-badge card-pending-badge--private'
						title={t('ingredients.privateIngredient')}>
						{t('ingredients.privateBadge')}
					</span>
				)}
				{ingredient.status === 'PENDING' && (
					<span className='card-pending-badge' title={t('ingredients.pendingReview')}>
						{t('ingredients.pendingBadge')}
					</span>
				)}{' '}
			</div>

			<div className='card-quick-actions'>
				{onAddToShopping && (
					<button
						className='card-action-btn'
						onClick={(e) => {
							e.stopPropagation()
							onAddToShopping(ingredient)
						}}
						title={t('ingredients.addToShopping')}>
						+
					</button>
				)}
				{onAddToWeekPlan && (
					<button
						className='card-action-btn'
						onClick={(e) => {
							e.stopPropagation()
							onAddToWeekPlan(ingredient)
						}}
						title={t('ingredients.addToWeekPlan')}>
						<CalendarAddIcon size={13} aria-hidden='true' />
					</button>
				)}
				{onToggleDislike && (
					<button
						className='card-action-btn card-action-btn--muted'
						onClick={(event) => {
							event.stopPropagation()
							onToggleDislike(ingredient)
						}}
						title={t(isDisliked ? 'ingredients.removeDisliked' : 'ingredients.markDisliked')}>
						{isDisliked ? (
							<LikeIcon size={14} aria-hidden='true' />
						) : (
							<DislikeIcon size={14} aria-hidden='true' />
						)}
					</button>
				)}
				<button
					className='card-action-btn'
					onClick={(e) => {
						e.stopPropagation()
						onEdit?.(ingredient)
					}}
					title={t('edit')}>
					<EditIcon size={13} aria-hidden='true' />
				</button>
				{onDelete && (
					<button
						className='card-action-btn card-action-btn--danger'
						onClick={(e) => {
							e.stopPropagation()
							onDelete(ingredient.id)
						}}
						title={t('delete')}>
						<DeleteIcon size={13} aria-hidden='true' />
					</button>
				)}
			</div>

			{/* Tags del ingrediente (igual que en recetas) */}
			{tags.length > 0 && (
				<div className={`card-tags${ingredient.imageUrl ? ' card-tags--over-image' : ''}`}>
					{tags.slice(0, 2).map((tag) => (
						<span
							key={tag.id}
							className='card-tag'
							style={tag.color ? ({ '--tag-color': tag.color } as React.CSSProperties) : undefined}>
							{tag.name}
						</span>
					))}
					{tags.length > 2 && <span className='card-tag card-tag--more'>+{tags.length - 2}</span>}
				</div>
			)}
		</div>
	)
}
