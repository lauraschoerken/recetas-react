export type RecipeView = 'mine' | 'public' | 'hidden'

export const RECIPE_VIEWS: RecipeView[] = ['mine', 'public', 'hidden']

const SERVER_FILTERS = {
	mine: { visibility: 'mine', hidden: 'exclude' },
	public: { visibility: 'public', hidden: 'exclude' },
	hidden: { visibility: 'all', hidden: 'only' },
} as const

export function readRecipeView(params: URLSearchParams) {
	const view: RecipeView =
		params.get('hidden') === 'only'
			? 'hidden'
			: params.get('visibility') === 'public'
				? 'public'
				: 'mine'
	return { view, ...SERVER_FILTERS[view] }
}

/** El autor elegido no tiene por qué existir en la otra vista. */
export function applyRecipeView(params: URLSearchParams, view: RecipeView): URLSearchParams {
	const next = new URLSearchParams(params)
	for (const key of ['visibility', 'hidden', 'author']) next.delete(key)
	next.set('page', '1')
	if (view === 'public') next.set('visibility', 'public')
	if (view === 'hidden') next.set('hidden', 'only')
	return next
}
