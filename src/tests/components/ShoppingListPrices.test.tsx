import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { ShoppingListContainer } from '@/components/pages/shopping/containers/ShoppingListContainer'
import { api } from '@/services/api'
import { ingredientTagService } from '@/services/ingredientExtras'
import { shoppingService } from '@/services/shopping'
import { storeService } from '@/services/store'

vi.mock('@/utils/dialog/DialogContext', () => ({
	useDialog: () => ({ toast: { success: vi.fn(), error: vi.fn() }, confirm: vi.fn() }),
}))

describe('shopping prices', () => {
	it('looks up prices on demand and sorts inside a tag, with unknown prices last', async () => {
		const user = userEvent.setup()
		const ingredients = ['Arroz', 'Cereales', 'Pasta']
		const tag = { id: 1, name: 'Despensa', isGlobal: true }
		vi.spyOn(shoppingService, 'getShoppingList').mockResolvedValue(
			ingredients.map((name, index) => ({
				ingredientId: index + 1, name, unit: 'g',
				totalQuantity: 100, quantityAtHome: 0, quantityToBuy: 100,
			}))
		)
		vi.spyOn(shoppingService, 'getDislikes').mockResolvedValue([])
		vi.spyOn(storeService, 'getAll').mockResolvedValue([])
		vi.spyOn(ingredientTagService, 'getAll').mockResolvedValue([tag])
		vi.spyOn(ingredientTagService, 'getBulkTagAssignments').mockResolvedValue({
			1: [tag], 2: [tag], 3: [tag],
		})
		const fetchPrices = vi.spyOn(api, 'post').mockResolvedValue([
			{ query: 'Arroz', offer: { price: 4, retailer: 'Dia' } },
			{ query: 'Cereales', offer: null },
			{ query: 'Pasta', offer: { price: 2, retailer: 'Mercadona' } },
		])

		render(<MemoryRouter><ShoppingListContainer /></MemoryRouter>)
		await screen.findByText('Arroz')
		expect(fetchPrices).not.toHaveBeenCalled()
		await user.click(screen.getByRole('button', { name: /shopping.lookupPrices/ }))
		expect(fetchPrices).toHaveBeenCalledWith('/shopping-list/supermarket-prices', { queries: ingredients })
		await screen.findByText('shopping.noExactPrice')
		await user.selectOptions(screen.getByRole('combobox', { name: 'shopping.sortList' }), 'priceAsc')
		await user.click(screen.getByRole('checkbox', { name: 'shopping.groupByCategory' }))
		expect(screen.getByRole('heading', { name: /Despensa/ })).toBeVisible()
		const rows = screen.getAllByRole('listitem')
		expect(within(rows[0]).getByText('Pasta')).toBeVisible()
		expect(within(rows[1]).getByText('Arroz')).toBeVisible()
		expect(within(rows[2]).getByText('Cereales')).toBeVisible()
	})
})
