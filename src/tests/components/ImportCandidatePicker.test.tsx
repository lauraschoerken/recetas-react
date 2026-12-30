import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ImportCandidatePicker } from '@/components/pages/recipe/components/ImportCandidatePicker'
import { ingredientService } from '@/services/ingredient'

const rice = {
	id: 1,
	name: 'Arroz',
	unit: 'g',
	status: 'GLOBAL',
	variants: [{ id: 1, name: 'Crudo', isDefault: true, calories: 350 }],
}
type Results = Awaited<ReturnType<typeof ingredientService.search>>
const many = (count: number) =>
	Array.from({ length: count }, (_, index) => ({
		...rice,
		id: index + 10,
		name: `Arroz ${index}`,
	})) as unknown as Results

describe('ImportCandidatePicker', () => {
	afterEach(() => vi.restoreAllMocks())

	const open = () => {
		const onChoose = vi.fn()
		render(<ImportCandidatePicker candidates={[rice]} onChoose={onChoose} />)
		return { onChoose, user: userEvent.setup(), input: screen.getByRole('textbox') }
	}

	it('shows enough to tell candidates apart and chooses one', async () => {
		const { user, onChoose } = open()

		expect(screen.getByText(/Crudo/)).toBeVisible()
		expect(screen.getByText(/350 kcal/)).toBeVisible()
		await user.click(screen.getByRole('button', { name: /arroz/i }))

		expect(onChoose).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
	})

	it('tells a failed search apart from no matches and retries it', async () => {
		const search = vi.spyOn(ingredientService, 'search').mockRejectedValueOnce(new Error('network'))
		const { user, input } = open()
		search.mockResolvedValue([])

		await user.type(input, 'yog')
		expect(await screen.findByRole('alert')).toBeVisible()
		await user.click(screen.getByRole('button', { name: /importSearchRetry/i }))

		expect(await screen.findByText(/importReviewNoMatches/i)).toBeVisible()
	})

	it('reaches results beyond the first ten', async () => {
		const search = vi
			.spyOn(ingredientService, 'search')
			.mockImplementation(async (_query, limit = 10) => many(Math.min(limit, 14)))
		const { user, input } = open()

		await user.type(input, 'arroz')
		await user.click(await screen.findByRole('button', { name: /importShowMore/i }))

		expect(await screen.findByText('Arroz 13')).toBeVisible()
		expect(search).toHaveBeenLastCalledWith('arroz', 20)
	})
})
