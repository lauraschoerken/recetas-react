import './ShoppingList.scss'

import { useTranslation } from 'react-i18next'

import { ShoppingItem } from '@/services/shopping'

import { ShoppingItemRow } from './ShoppingItem'

interface ShoppingListProps {
	items: ShoppingItem[]
	priceLabels?: Record<number, string>
	checkedItems: Set<number>
	onToggle: (id: number) => void
	onExclude?: (id: number) => void
	onDislike?: (id: number) => void
	sectionTitle?: string
	quantityOverrides?: Record<number, number>
	onQuantityOverride?: (id: number, qty: number) => void
	unitOverrides?: Record<number, string>
	onUnitOverride?: (id: number, unit: string, qty: number) => void
}

export function ShoppingList({
	items,
	priceLabels,
	checkedItems,
	onToggle,
	onExclude,
	onDislike,
	sectionTitle,
	quantityOverrides,
	onQuantityOverride,
	unitOverrides,
	onUnitOverride,
}: ShoppingListProps) {
	const { t } = useTranslation()

	if (items.length === 0) {
		return (
			<div className='empty-state'>
				<p>{t('shopping.emptyList')}</p>
				<p className='text-secondary text-sm mt-1'>{t('shopping.emptyHint')}</p>
			</div>
		)
	}

	const uncheckedItems = items.filter((item) => !checkedItems.has(item.ingredientId))
	const checked = items.filter((item) => checkedItems.has(item.ingredientId))

	return (
		<div className='shopping-list'>
			{uncheckedItems.length > 0 && (
				<div className='shopping-list-section'>
					<h3 className='shopping-list-title'>
						{sectionTitle ? (
							<>
								<span className='shopping-list-group-label'>{sectionTitle}</span>{' '}
								<span className='shopping-list-count'>({uncheckedItems.length})</span>
							</>
						) : (
							<>
								{t('shopping.toBuy')} ({uncheckedItems.length})
							</>
						)}
					</h3>
					<ul className='shopping-list-items'>
						{uncheckedItems.map((item) => (
							<ShoppingItemRow
								key={item.ingredientId}
								item={item}
								priceLabel={priceLabels?.[item.ingredientId]}
								checked={false}
								onToggle={() => onToggle(item.ingredientId)}
								onExclude={onExclude ? () => onExclude(item.ingredientId) : undefined}
								onDislike={onDislike ? () => onDislike(item.ingredientId) : undefined}
								quantityOverride={quantityOverrides?.[item.ingredientId]}
								onQuantityOverride={
									onQuantityOverride
										? (qty) => onQuantityOverride(item.ingredientId, qty)
										: undefined
								}
								unitOverride={unitOverrides?.[item.ingredientId]}
								onUnitOverride={
									onUnitOverride
										? (unit, qty) => onUnitOverride(item.ingredientId, unit, qty)
										: undefined
								}
							/>
						))}
					</ul>
				</div>
			)}

			{checked.length > 0 && (
				<div className='shopping-list-section'>
					<h3 className='shopping-list-title text-secondary'>
						{t('shopping.purchased')} ({checked.length})
					</h3>
					<ul className='shopping-list-items shopping-list-checked'>
						{checked.map((item) => (
							<ShoppingItemRow
								key={item.ingredientId}
								item={item}
								priceLabel={priceLabels?.[item.ingredientId]}
								checked={true}
								onToggle={() => onToggle(item.ingredientId)}
								quantityOverride={quantityOverrides?.[item.ingredientId]}
								onQuantityOverride={
									onQuantityOverride
										? (qty) => onQuantityOverride(item.ingredientId, qty)
										: undefined
								}
								unitOverride={unitOverrides?.[item.ingredientId]}
								onUnitOverride={
									onUnitOverride
										? (unit, qty) => onUnitOverride(item.ingredientId, unit, qty)
										: undefined
								}
							/>
						))}
					</ul>
				</div>
			)}
		</div>
	)
}
