import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { RecipeImportPreview } from '@/components/pages/recipe/components/RecipeImportPreview'

vi.mock('react-i18next', () => ({
	useTranslation: () => ({
		t: (key: string, values?: Record<string, unknown>) => values?.name || key,
	}),
}))

describe('RecipeImportPreview', () => {
	it('shows the parent recipe, nested recipe, ingredients and chosen resolutions', () => {
		const onChange = vi.fn()
		render(
			<RecipeImportPreview
				recipes={[
					{
						title: 'Lasaña completa',
						servings: 2,
						ingredients: [{ name: 'Queso', quantity: 100, unit: 'g' }],
						components: [
							{
								name: 'Pasta',
								options: [
									{
										name: 'Pasta casera',
										isDefault: true,
										recipe: {
											title: 'Pasta fresca casera',
											ingredients: [{ ingredientName: 'Harina', quantity: 200, unit: 'g' }],
										},
									},
								],
							},
						],
					},
				]}
				conflicts={[{ key: 'queso', ingredientName: 'Queso rallado' }]}
				resolutions={{ queso: { ingredientId: 12, name: 'Queso mozzarella' } }}
				onChange={onChange}
			/>
		)

		expect(screen.getByText('Lasaña completa')).toBeInTheDocument()
		expect(screen.getByText('Pasta fresca casera')).toBeInTheDocument()
		expect(screen.getByText('Harina')).toBeInTheDocument()
		expect(screen.getByText('Queso mozzarella')).toBeInTheDocument()
	})

	it('allows editing recipe fields and changing the default component option', async () => {
		const user = userEvent.setup()
		const onChange = vi.fn()
		const recipes = [
			{
				title: 'Lasaña',
				imageUrl: 'https://example.com/old.jpg',
				instructions: 'Instrucciones anteriores',
				components: [
					{
						name: 'Pasta',
						options: [
							{ name: 'Casera', isDefault: true },
							{ name: 'Comprada', isDefault: false },
						],
					},
				],
			},
		]
		const { rerender } = render(
			<RecipeImportPreview recipes={recipes} conflicts={[]} resolutions={{}} onChange={onChange} />
		)

		await user.click(screen.getByRole('button', { name: 'recipes.importPreviewEdit' }))
		const imageInput = screen.getByLabelText('recipes.importPreviewFieldImage')
		fireEvent.change(imageInput, { target: { value: 'https://example.com/new.jpg' } })

		expect(onChange).toHaveBeenCalled()
		const changedRecipes = onChange.mock.calls.at(-1)?.[0]
		expect(changedRecipes[0].imageUrl).toBe('https://example.com/new.jpg')

		rerender(
			<RecipeImportPreview
				recipes={changedRecipes}
				conflicts={[]}
				resolutions={{}}
				onChange={onChange}
			/>
		)
		await user.click(screen.getByLabelText('Comprada'))
		const defaultChange = onChange.mock.calls.at(-1)?.[0]
		expect(defaultChange[0].components[0].options[1].isDefault).toBe(true)
		expect(defaultChange[0].components[0].options[0].isDefault).toBe(false)
	})
})
