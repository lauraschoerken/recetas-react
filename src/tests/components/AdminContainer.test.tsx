import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminContainer } from '@/components/pages/admin/containers/AdminContainer'
import { SupermarketPricesPanel } from '@/components/pages/admin/containers/SupermarketPricesPanel'
import { adminService } from '@/services/admin'
import { backupService } from '@/services/backup'

const confirmMock = vi.fn().mockResolvedValue(true)
const toastMock = { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }

vi.mock('@/utils/dialog/DialogContext', () => ({
	useDialog: () => ({ confirm: confirmMock, toast: toastMock }),
}))

describe('AdminContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks()
		confirmMock.mockResolvedValue(true)
		vi.spyOn(adminService, 'getUsers').mockResolvedValue({
			data: [
				{
					id: 1,
					name: 'Laura Admin',
					email: 'laura@example.com',
					role: 'ADMIN',
					createdAt: '2026-01-02T00:00:00.000Z',
				},
			],
			total: 1,
		})
		vi.spyOn(adminService, 'getPendingIngredients').mockResolvedValue([
			{
				id: 8,
				name: 'Pimienta rosa',
				unit: 'g',
				status: 'PENDING',
				variants: [],
				conversions: [],
			},
		])
		vi.spyOn(adminService, 'getPendingProposals').mockResolvedValue([
			{
				id: 12,
				type: 'EDIT_FIELD',
				status: 'PENDING',
				proposedByUserId: 2,
				proposedBy: { id: 2, name: 'Demo', email: 'demo@example.com' },
				ingredientId: 8,
				ingredient: { id: 8, name: 'Pimienta rosa' },
				fieldName: 'name',
				currentValue: 'Pimienta',
				proposedValue: 'Pimienta rosa',
				createdAt: '2026-01-02T00:00:00.000Z',
			},
		])
		vi.spyOn(adminService, 'getIngredientAudit').mockResolvedValue({
			data: [],
			total: 0,
			page: 1,
			pageSize: 30,
			summary: { UNREVIEWED: 0, MISSING_MACROS: 0, MISSING_IMAGE: 0, POSSIBLE_DUPLICATE: 0 },
		})
		vi.spyOn(adminService, 'approveIngredient').mockResolvedValue()
		vi.spyOn(adminService, 'syncMedia').mockResolvedValue({
			checked: 4,
			localized: 2,
			skipped: 2,
			failed: [],
		})
		vi.spyOn(backupService, 'downloadAdminBackupJson').mockResolvedValue()
	})

	it('busca nutrición y precios para el producto seleccionado y permite revisar los macros', async () => {
		const user = userEvent.setup()
		const nutrition = vi.spyOn(adminService, 'searchExternalIngredients').mockResolvedValue([{
			source: 'OPEN_FOOD_FACTS', externalId: '123', name: 'Turrón blando', imageUrl: null,
			unit: 'g', calories: 510, protein: 12, carbs: 44, fat: 31, fiber: null, raw: {},
		}])
		const prices = vi.spyOn(adminService, 'searchSupermarketPrices').mockResolvedValue({
			query: 'Turrón 250 g', offers: [],
		})
		const importIngredient = vi.spyOn(adminService, 'importExternalIngredient').mockResolvedValue({
			id: 13, name: 'Turrón blando', unit: 'g', status: 'GLOBAL', variants: [], conversions: [],
		})

		render(<AdminContainer />)
		await user.click(screen.getByRole('tab', { name: 'admin.tabs.externalIngredients' }))
		await user.type(await screen.findByRole('textbox', { name: 'admin.external.productList' }),
			'Leche 1 L{enter}Turrón 250 g')
		await user.selectOptions(screen.getByRole('combobox', { name: 'admin.external.productToSearch' }), '1')
		await user.click(screen.getByRole('button', { name: 'admin.external.searchBoth' }))

		expect(nutrition).toHaveBeenCalledWith('OPEN_FOOD_FACTS', 'Turrón 250 g')
		expect(prices).toHaveBeenCalledWith('Turrón 250 g')
		const calories = await screen.findByRole('spinbutton', { name: 'admin.external.calories' })
		expect(calories).toHaveValue(510)
		await user.clear(calories)
		await user.type(calories, '520')
		await user.click(screen.getByRole('button', { name: 'admin.external.import' }))
		expect(importIngredient).toHaveBeenCalledWith(expect.objectContaining({ calories: 520, fiber: null }))
	})

	it('usa el nombre del ingrediente y permite volver a consultar el precio', async () => {
		const user = userEvent.setup()
		const prices = vi.spyOn(adminService, 'searchSupermarketPrices')
			.mockResolvedValue({ query: 'Turrón blando', offers: [] })
		render(<SupermarketPricesPanel ingredientName='Turrón blando' />)
		expect(screen.getByRole('searchbox')).toHaveValue('Turrón blando')
		await user.click(screen.getByRole('button', { name: 'search' }))
		await user.click(await screen.findByRole('button', { name: 'admin.prices.refresh' }))
		expect(prices.mock.calls).toEqual([['Turrón blando'], ['Turrón blando']])
	})

	it('permite recorrer todas las pestañas manteniendo su contenido funcional', async () => {
		const user = userEvent.setup()
		render(<AdminContainer />)

		expect(await screen.findByText('Laura Admin')).toBeVisible()
		const tabs = await screen.findAllByRole('tab')
		expect(tabs).toHaveLength(8)

		await user.click(screen.getByRole('tab', { name: /admin\.tabs\.externalIngredients/i }))
		expect(await screen.findByText('admin.external.title')).toBeVisible()

		vi.spyOn(adminService, 'searchSupermarketPrices').mockResolvedValue({
			query: 'Turrón 250 g',
			offers: [{
				retailer: 'Mercadona', name: 'Turrón Hacendado', price: 2.5,
				unitPrice: 10, unit: 'kg', match: 'substitute',
				sourceUrl: 'https://tienda.mercadona.es/product/123',
			}],
		})
		await user.click(screen.getByRole('tab', { name: 'admin.tabs.supermarketPrices' }))
		await user.type(await screen.findByRole('searchbox'), 'Turrón 250 g')
		await user.click(screen.getByRole('button', { name: 'search' }))
		expect(await screen.findByText('Turrón Hacendado')).toBeVisible()
		expect(screen.getByText('admin.prices.substitute')).toBeVisible()

		await user.click(screen.getByRole('tab', { name: /admin\.tabs\.media/i }))
		await user.click(screen.getByRole('button', { name: /admin\.media\.sync/i }))
		await waitFor(() => expect(adminService.syncMedia).toHaveBeenCalled())

		await user.click(screen.getByRole('tab', { name: /admin\.tabs\.audit/i }))
		expect(await screen.findByRole('tabpanel', { name: /admin\.tabs\.audit/i })).toBeVisible()

		await user.click(
			screen.getByRole('tab', { name: /admin\.tabs\.pendingIngredients/i })
		)
		expect(await screen.findByText('Pimienta rosa')).toBeVisible()

		await user.click(screen.getByRole('tab', { name: /admin\.tabs\.proposals/i }))
		expect((await screen.findAllByText(/Pimienta rosa/)).length).toBeGreaterThan(0)

		await user.click(screen.getByRole('tab', { name: /backup/i }))
		expect(await screen.findByRole('tabpanel', { name: /backup/i })).toBeVisible()
	})

	it('confirma y ejecuta la aprobación de un ingrediente pendiente', async () => {
		const user = userEvent.setup()
		render(<AdminContainer />)
		await screen.findByText('Laura Admin')

		await user.click(
			screen.getByRole('tab', { name: /admin\.tabs\.pendingIngredients/i })
		)
		await screen.findByText('Pimienta rosa')
		await user.click(screen.getByRole('button', { name: /admin\.approve/i }))

		await waitFor(() => expect(confirmMock).toHaveBeenCalled())
		await waitFor(() => expect(adminService.approveIngredient).toHaveBeenCalledWith(8))
	})
})
