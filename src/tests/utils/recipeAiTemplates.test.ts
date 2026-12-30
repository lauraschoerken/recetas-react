import { describe, expect, it } from 'vitest'

import {
	getRecipeAiPackage,
	getRecipeJsonExample,
	MEALAGENDA_RECIPE_IMPORT_CONTRACT_VERSION,
} from '@/utils/recipeAiTemplates'

describe('recipe AI templates', () => {
	it.each(['es', 'en'] as const)('builds a self-contained %s minimal package', (language) => {
		const json = getRecipeJsonExample(language)
		const example = JSON.parse(json)
		const packageText = getRecipeAiPackage(language)

		expect(packageText).toContain(`v${MEALAGENDA_RECIPE_IMPORT_CONTRACT_VERSION}`)
		expect(packageText).toContain(json)
		expect(example.difficulty).toBe('easy')
		expect(example.isPublic).toBe(false)
		expect(example.imageUrl).toBeNull()
		expect(example.ingredients[0].ingredientBaseUnit).toBe('g')
		expect(example.ingredients[0].imageUrl).toBeNull()
		expect(Object.values(example.ingredients[0].variants[0])).not.toContain(null)
		expect(example).not.toHaveProperty('tags')
		expect(example.ingredients[0]).not.toHaveProperty('id')
		expect(packageText).not.toContain('example.com')
		expect(json).not.toContain('https://')
		expect(packageText).toMatch(language === 'es' ? /pon null, nunca 0/ : /use null, never 0/)
	})

	it('keeps the advanced example within the supported component contract', () => {
		const example = JSON.parse(getRecipeJsonExample('es', 'advanced'))
		const serialized = JSON.stringify(example)

		expect(example.components).toHaveLength(2)
		expect(example.components[0].options[0].ingredientName).toBeTruthy()
		expect(serialized).not.toContain('recipeId')
		expect(example.components[1].options).toHaveLength(2)
		expect(example.components[1].options[0].ingredientName).toBeTruthy()
		expect(example.components[1].options[0].ingredientName).toContain('Orlando')
		expect(example.components[1].options[0].ingredientName).toBe('Tomate frito Orlando')
		expect(example.components[1].options[0].imageUrl).toBeNull()
		expect(Object.values(example.components[1].options[0].variants[0])).not.toContain(null)
		expect(example.components[1].options[0]).not.toHaveProperty('recipe')
		expect(example.components[1].options[1].recipe.title).toBeTruthy()
		expect(example.components[1].options[1]).not.toHaveProperty('ingredientName')
		expect(example.components[1].options[1].recipe.imageUrl).toBeNull()
		expect(getRecipeAiPackage('es', 'advanced')).toContain(
			'FLUJO RÁPIDO OBLIGATORIO: haz como máximo UNA ronda breve de preguntas'
		)
		expect(getRecipeAiPackage('es', 'advanced')).toContain(
			'No bloquees la salida buscando perfección.'
		)
		expect(getRecipeAiPackage('es', 'advanced')).not.toContain(
			'Si no puedes verificar todas las fotos'
		)
		expect(getRecipeAiPackage('es')).toContain(
			'Esta estructura está soportada por MealAgenda: no preguntes cómo representar alternativas'
		)
		expect(getRecipeAiPackage('es')).toContain(
			'nombres vagos como "bechamel comprada"'
		)
		expect(getRecipeAiPackage('es')).toContain('Todos los nombres deben ser reutilizables')
		expect(getRecipeAiPackage('es')).toContain('nunca Special:Redirect/file')
		expect(serialized).not.toContain('"tags":')
	})
})
