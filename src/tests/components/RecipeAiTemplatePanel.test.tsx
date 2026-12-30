import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { RecipeAiTemplatePanel } from '@/components/pages/profile/components/RecipeAiTemplatePanel'
import { copyTextToClipboard } from '@/utils/clipboard'

const mocks = vi.hoisted(() => ({
	language: 'es',
	success: vi.fn(),
	error: vi.fn(),
}))

vi.mock('react-i18next', () => ({
	useTranslation: () => ({
		t: (key: string) => key,
		i18n: { resolvedLanguage: mocks.language },
	}),
}))

vi.mock('@/utils/dialog/DialogContext', () => ({
	useDialog: () => ({ toast: { success: mocks.success, error: mocks.error } }),
}))

vi.mock('@/utils/clipboard', () => ({ copyTextToClipboard: vi.fn() }))

describe('RecipeAiTemplatePanel', () => {
	beforeEach(() => {
		mocks.language = 'es'
		vi.mocked(copyTextToClipboard).mockResolvedValue(undefined)
	})

	it('copies the complete advanced package by default', async () => {
		render(<RecipeAiTemplatePanel />)

		await userEvent.click(
			screen.getByRole('button', { name: 'settings.copyInstructionsAndExample' })
		)

		const copied = vi.mocked(copyTextToClipboard).mock.calls[0][0]
		expect(copied).toContain('Quiero una receta importable en MealAgenda')
		expect(copied).toContain('REGLAS DE COMPONENTES Y ALTERNATIVAS')
		expect(copied).toContain('FLUJO RÁPIDO OBLIGATORIO')
		expect(copied).toContain('"ingredientName": "Tomate frito Orlando"')
		expect(copied).toContain('"recipe": {')
		expect(mocks.success).toHaveBeenCalledWith('settings.instructionsAndExampleCopied')
	})

	it('switches to the advanced JSON-only example', async () => {
		render(<RecipeAiTemplatePanel />)
		fireEvent.change(screen.getByRole('combobox', { name: 'settings.recipeTemplateMode' }), {
			target: { value: 'advanced' },
		})

		await userEvent.click(screen.getByRole('button', { name: 'settings.copyJsonExample' }))

		const copied = vi.mocked(copyTextToClipboard).mock.calls[0][0]
		const parsed = JSON.parse(copied)
		expect(parsed.components).toHaveLength(2)
		expect(parsed.components[1].options[0].ingredientName).toBeTruthy()
		expect(parsed.components[1].options[1].recipe.title).toBeTruthy()
		expect(copied).not.toContain('Quiero una receta importable')
	})

	it('uses the active UI language', () => {
		mocks.language = 'en'
		render(<RecipeAiTemplatePanel />)

		expect(
			(
				screen.getByRole('textbox', {
					name: 'settings.recipeTemplatePreview',
				}) as HTMLTextAreaElement
			).value
		).toContain('I want a recipe that can be imported into MealAgenda')
	})
})
