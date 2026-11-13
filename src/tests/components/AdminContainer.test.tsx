import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminContainer } from '@/components/pages/admin/containers/AdminContainer'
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
		vi.spyOn(backupService, 'downloadAdminBackupJson').mockResolvedValue()
	})

	it('permite recorrer todas las pestañas manteniendo su contenido funcional', async () => {
		const user = userEvent.setup()
		render(<AdminContainer />)

		expect(await screen.findByText('Laura Admin')).toBeVisible()
		const tabs = await screen.findAllByRole('tab')
		expect(tabs).toHaveLength(5)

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
