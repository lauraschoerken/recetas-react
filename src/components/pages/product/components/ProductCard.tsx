import './ProductCard.scss'

import { useTranslation } from 'react-i18next'

import { DeleteIcon, DislikeIcon, EditIcon, HideIcon, LikeIcon } from '@/components/shared/icons'
import { Product } from '@/services/product'
import { thumbnail } from '@/utils/thumbnail'

interface ProductCardProps {
	product: Product
	isAdmin?: boolean
	onEdit?: (product: Product) => void
	onDelete?: (product: Product) => void
	onOverride?: (product: Product) => void
	onHide?: (product: Product) => void
	onAddToShopping?: (product: Product) => void
	onAddToHome?: (product: Product) => void
	onToggleDislike?: (product: Product) => void
	isDisliked?: boolean
}

export function ProductCard({
	product,
	isAdmin,
	onEdit,
	onDelete,
	onOverride,
	onHide,
	onAddToShopping,
	onAddToHome,
	onToggleDislike,
	isDisliked = false,
}: ProductCardProps) {
	const { t } = useTranslation()

	const capitalizedName = product.name.charAt(0).toUpperCase() + product.name.slice(1)
	const isGlobal = product.status === 'GLOBAL'

	const handleCardClick = () => {
		if (isGlobal) onOverride?.(product)
		else onEdit?.(product)
	}

	return (
		<div className={`ingredient-card${isDisliked ? ' ingredient-card--disliked' : ''}`}>
			<div
				className='card-clickable'
				onClick={handleCardClick}
				role='button'
				tabIndex={0}
				onKeyDown={(e) => e.key === 'Enter' && handleCardClick()}>
				{product.imageUrl ? (
					<div className='card-cover' style={{ backgroundImage: `url(${thumbnail(product.imageUrl, 640)})` }}>
						<div className='card-info-overlay'>
							<span className='ingredient-name is-over-image'>{capitalizedName}</span>
						</div>
					</div>
				) : (
					<div className='card-no-image'>
						<span className='ingredient-name'>{capitalizedName}</span>
						<p className='card-macros'>
							{t(isGlobal ? 'products.globalBadge' : 'products.privateBadge')}
						</p>
					</div>
				)}

				{isGlobal && (
					<span className='product-badge product-badge--global' title={t('products.globalBadge')}>
						G
					</span>
				)}
			</div>

			<div className='card-quick-actions'>
				{onAddToShopping && (
					<button
						className='card-action-btn'
						onClick={(e) => {
							e.stopPropagation()
							onAddToShopping(product)
						}}
						title={t('products.addToShopping')}>
						+
					</button>
				)}
				{onAddToHome && (
					<button
						className='card-action-btn'
						onClick={(e) => {
							e.stopPropagation()
							onAddToHome(product)
						}}
						title={t('products.addToHome')}>
						🏠
					</button>
				)}
				{onToggleDislike && (
					<button
						className='card-action-btn card-action-btn--muted'
						onClick={(event) => {
							event.stopPropagation()
							onToggleDislike(product)
						}}
						title={t(isDisliked ? 'products.removeDisliked' : 'products.markDisliked')}>
						{isDisliked ? <LikeIcon size={14} aria-hidden='true' /> : <DislikeIcon size={14} aria-hidden='true' />}
					</button>
				)}
				{isGlobal ? (
					<>
						<button
							className='card-action-btn card-action-btn--override'
							onClick={(e) => {
								e.stopPropagation()
								onOverride?.(product)
							}}
							title={t('products.customizeTitle')}>
							<EditIcon size={13} aria-hidden='true' />
						</button>
						{isAdmin ? (
							<button
								className='card-action-btn card-action-btn--danger'
								onClick={(e) => {
									e.stopPropagation()
									onDelete?.(product)
								}}
								title={t('delete')}>
								<DeleteIcon size={13} aria-hidden='true' />
							</button>
						) : (
							<button
								className='card-action-btn card-action-btn--muted'
								onClick={(e) => {
									e.stopPropagation()
									onHide?.(product)
								}}
								title={t('products.hide')}>
								<HideIcon size={13} aria-hidden='true' />
							</button>
						)}
					</>
				) : (
					<>
						<button
							className='card-action-btn'
							onClick={(e) => {
								e.stopPropagation()
								onEdit?.(product)
							}}
							title={t('edit')}>
							<EditIcon size={13} aria-hidden='true' />
						</button>
						<button
							className='card-action-btn card-action-btn--danger'
							onClick={(e) => {
								e.stopPropagation()
								onDelete?.(product)
							}}
							title={t('delete')}>
							<DeleteIcon size={13} aria-hidden='true' />
						</button>
					</>
				)}
			</div>
		</div>
	)
}
