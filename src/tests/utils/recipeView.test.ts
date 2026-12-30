import { describe, expect, it } from 'vitest'

import { applyRecipeView, readRecipeView } from '@/utils/recipeView'

const read = (query: string) => readRecipeView(new URLSearchParams(query))

describe('recipe views', () => {
	it('opens on my recipes, also for old mixed links', () => {
		expect(read('')).toEqual({ view: 'mine', visibility: 'mine', hidden: 'exclude' })
		expect(read('visibility=all').view).toBe('mine')
		expect(read('visibility=private').view).toBe('mine')
	})

	it('reads the public and hidden views from the address', () => {
		expect(read('visibility=public')).toEqual({ view: 'public', visibility: 'public', hidden: 'exclude' })
		expect(read('hidden=only')).toEqual({ view: 'hidden', visibility: 'all', hidden: 'only' })
	})

	it('writes the view back and drops filters that belong to the previous one', () => {
		const from = new URLSearchParams('page=3&author=7&q=sopa')

		expect(applyRecipeView(from, 'public').toString()).toBe('page=1&q=sopa&visibility=public')
		expect(applyRecipeView(from, 'hidden').toString()).toBe('page=1&q=sopa&hidden=only')
		expect(applyRecipeView(new URLSearchParams('visibility=public'), 'mine').toString()).toBe('page=1')
	})
})
