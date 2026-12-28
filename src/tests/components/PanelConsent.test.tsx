import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { panel, dialog } = vi.hoisted(() => ({
	panel: { authorize: vi.fn(), getLinks: vi.fn(), removeLink: vi.fn() },
	dialog: { toast: { success: vi.fn(), error: vi.fn() }, confirm: vi.fn() },
}))

vi.mock('@/services/panel', () => ({ panelService: panel }))
vi.mock('@/services/auth', () => ({ authService: { getUser: () => ({ name: 'Laura' }) } }))
vi.mock('@/utils/dialog/DialogContext', () => ({ useDialog: () => dialog }))
vi.mock('react-i18next', () => ({
	useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }),
}))

import { PanelConsentContainer } from '@/components/pages/auth/containers/PanelConsentContainer'
import { PanelLinks } from '@/components/pages/profile/components/PanelLinks'

const address = (scope: string) =>
	`/integrations/household/authorize?client_id=household&redirect_uri=https%3A%2F%2Fpanel.test%2Fvuelta&state=${'s'.repeat(32)}&code_challenge=${'c'.repeat(43)}&code_challenge_method=S256&scope=${encodeURIComponent(scope)}`

const show = (scope: string, onRedirect = vi.fn()) => {
	render(
		<MemoryRouter initialEntries={[address(scope)]}>
			<PanelConsentContainer onRedirect={onRedirect} />
		</MemoryRouter>
	)
	return onRedirect
}

describe('PanelConsentContainer', () => {
	beforeEach(() => vi.clearAllMocks())

	it('lists what will be read and goes back after allowing', async () => {
		panel.authorize.mockResolvedValue('https://panel.test/vuelta?code=x')
		const onRedirect = show('profile.read mealplan.read')

		expect(screen.getByText('profile.panel.scopes.mealplan')).toBeTruthy()
		expect(screen.queryByText('profile.panel.scopes.shopping')).toBeNull()
		fireEvent.click(screen.getByText('profile.panel.allow'))
		await waitFor(() => expect(onRedirect).toHaveBeenCalledWith('https://panel.test/vuelta?code=x'))
		expect(panel.authorize).toHaveBeenCalledWith(
			expect.objectContaining({ scopes: ['profile.read', 'mealplan.read'] }),
			true
		)
	})

	it('stays on the page when the server refuses', async () => {
		panel.authorize.mockRejectedValue(new Error('No registrada'))
		const onRedirect = show('shopping.read')

		fireEvent.click(screen.getByText('profile.panel.allow'))
		expect(await screen.findByText('No registrada')).toBeTruthy()
		expect(onRedirect).not.toHaveBeenCalled()
	})

	it('does not offer to allow an unknown permission', () => {
		show('profile.read everything.write')
		expect(screen.queryByText('profile.panel.allow')).toBeNull()
		expect(screen.getByRole('alert')).toBeTruthy()
	})
})

describe('PanelLinks', () => {
	beforeEach(() => vi.clearAllMocks())

	it('removes a link after confirming', async () => {
		panel.getLinks
			.mockResolvedValueOnce([{ id: 'uno', createdAt: '2026-12-28T10:00:00Z', lastUsedAt: null }])
			.mockResolvedValue([])
		panel.removeLink.mockResolvedValue({})
		dialog.confirm.mockResolvedValue(true)
		render(<PanelLinks />)

		fireEvent.click(await screen.findByText('profile.panel.remove'))
		await waitFor(() => expect(panel.removeLink).toHaveBeenCalledWith('uno'))
		await waitFor(() => expect(screen.queryByText('Household')).toBeNull())
	})
})
