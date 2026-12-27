import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { access, dialog } = vi.hoisted(() => ({
	access: {
		getSessions: vi.fn(),
		closeSession: vi.fn(),
		closeOtherSessions: vi.fn(),
		getKeys: vi.fn(),
		createKey: vi.fn(),
		removeKey: vi.fn(),
	},
	dialog: { toast: { success: vi.fn(), error: vi.fn() }, confirm: vi.fn() },
}))

vi.mock('@/services/access', () => ({ accessService: access }))
vi.mock('@/utils/dialog/DialogContext', () => ({ useDialog: () => dialog }))
vi.mock('react-i18next', () => ({
	useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }),
}))

import { AssistantPanel } from '@/components/pages/profile/components/AssistantPanel'
import { SessionsPanel } from '@/components/pages/profile/components/SessionsPanel'

const session = (id: string, current: boolean) => ({
	id,
	current,
	userAgent: null,
	createdAt: '2026-12-27T10:00:00Z',
	lastSeenAt: '2026-12-27T10:00:00Z',
	expiresAt: '2027-12-27T10:00:00Z',
})

describe('SessionsPanel', () => {
	beforeEach(() => vi.clearAllMocks())

	it('closes another session but never offers to close the current one', async () => {
		access.getSessions.mockResolvedValue([session('actual', true), session('otra', false)])
		access.closeSession.mockResolvedValue({})
		render(<SessionsPanel />)

		const buttons = await screen.findAllByText('profile.sessions.close')
		expect(buttons).toHaveLength(1)
		fireEvent.click(buttons[0])
		await waitFor(() => expect(access.closeSession).toHaveBeenCalledWith('otra'))
	})

	it('asks before closing all the others', async () => {
		access.getSessions.mockResolvedValue([session('actual', true), session('otra', false)])
		dialog.confirm.mockResolvedValue(false)
		render(<SessionsPanel />)

		fireEvent.click(await screen.findByText('profile.sessions.closeOthers'))
		await waitFor(() => expect(dialog.confirm).toHaveBeenCalled())
		expect(access.closeOtherSessions).not.toHaveBeenCalled()
	})

	it('offers a retry when loading fails', async () => {
		access.getSessions.mockRejectedValueOnce(new Error('x')).mockResolvedValue([session('a', true)])
		render(<SessionsPanel />)

		fireEvent.click(await screen.findByText('retry'))
		expect(await screen.findByText('profile.sessions.current')).toBeTruthy()
	})
})

describe('AssistantPanel', () => {
	beforeEach(() => vi.clearAllMocks())

	it('creates a read-only key by default and shows it once', async () => {
		access.getKeys.mockResolvedValue([])
		access.createKey.mockResolvedValue({
			id: 1,
			name: 'Portátil',
			canWrite: false,
			createdAt: '2026-12-27T10:00:00Z',
			lastUsedAt: null,
			key: 'ma_prueba',
		})
		const { unmount } = render(<AssistantPanel />)

		fireEvent.change(await screen.findByLabelText('profile.assistant.name'), {
			target: { value: ' Portátil ' },
		})
		fireEvent.click(screen.getByText('profile.assistant.create'))
		expect(await screen.findByText('ma_prueba')).toBeTruthy()
		expect(access.createKey).toHaveBeenCalledWith('Portátil', false)

		unmount()
		render(<AssistantPanel />)
		await waitFor(() => expect(access.getKeys).toHaveBeenCalledTimes(3))
		expect(screen.queryByText('ma_prueba')).toBeNull()
	})
})
