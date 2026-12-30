import './RecipeDetail.scss'
import './RecipeForm.scss'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { ImageUploadButton } from '@/components/shared/image-upload/ImageUploadButton'
import { IngredientItem, IngredientsList } from '@/components/shared/ingredients-list'
import { MarkdownEditor } from '@/components/shared/markdown-editor/MarkdownEditor'
import { StepsList } from '@/components/shared/steps-list'
import { api } from '@/services/api'
import { CreateComponentData, CreateRecipeData, Recipe, recipeService } from '@/services/recipe'
import { normalizeText } from '@/utils/normalize'
import { thumbnail } from '@/utils/thumbnail'

import { ComponentsEditor } from './features/ComponentsEditor'
import { IncludedRecipe, IncludedRecipes } from './features/IncludedRecipes'
import { NutritionEditor } from './features/NutritionEditor'

interface NutritionSummary {
	calories: number
	protein: number
	carbs: number
	fat: number
	fiber: number
	hasData: boolean
}

interface CustomMacrosState {
	customCalories?: number | null
	customProtein?: number | null
	customCarbs?: number | null
	customFat?: number | null
	customFiber?: number | null
}

const getQuantityFactor = (unit: string, quantity: number): number => {
	const u = unit.toLowerCase()
	if (u === 'g' || u === 'ml') {
		return quantity / 100
	}
	if (u === 'kg' || u === 'l') {
		return (quantity * 1000) / 100
	}
	return quantity
}

function capitalizeFirst(str: string): string {
	if (!str) return str
	return str.charAt(0).toUpperCase() + str.slice(1)
}

interface FormErrors {
	title?: string
	servings?: string
	ingredients?: string
	ingredientItems?: Record<string, string>
	components?: string
}

interface RecipeFormProps {
	initialData?: Recipe
	onSubmit: (data: CreateRecipeData) => void
	onCancel: () => void
	loading: boolean
	error: string | null
	thresholdConfig?: {
		minServings: string
		hasThreshold: boolean
		onChange: (value: string) => void
		onSave: () => void
		onDelete: () => void
	}
	// Props used when creating a recipe: allow entering a minServings value
	createMinServings?: string
	onChangeCreateMinServings?: (value: string) => void
}

export function RecipeForm({
	initialData,
	onSubmit,
	onCancel,
	loading,
	error,
	thresholdConfig,
	createMinServings,
	onChangeCreateMinServings,
}: RecipeFormProps) {
	const { t } = useTranslation()
	const [title, setTitle] = useState(initialData?.title || '')
	const [similarRecipes, setSimilarRecipes] = useState<Recipe[]>([])
	const [description, setDescription] = useState(initialData?.description || '')
	const [imageUrl, setImageUrl] = useState(initialData?.imageUrl || '')
	const [cookTimeMinutes, setCookTimeMinutes] = useState(initialData?.cookTimeMinutes || 0)
	const [difficulty, setDifficulty] = useState(initialData?.difficulty || '')
	const [steps, setSteps] = useState<string[]>(
		initialData?.instructions
			? initialData.instructions.includes('\n---\n')
				? initialData.instructions
						.split('\n---\n')
						.map((s) => s.trim())
						.filter((s) => s)
				: initialData.instructions.split('\n').filter((s) => s.trim())
			: []
	)
	const [servings, setServings] = useState(initialData?.servings || 4)
	const [isPublic, setIsPublic] = useState(initialData?.isPublic ?? true)
	const [defaultLocation, setDefaultLocation] = useState(initialData?.defaultLocation || '')

	useEffect(() => {
		if (title.trim().length < 3) {
			setSimilarRecipes([])
			return
		}
		const timer = window.setTimeout(() => {
			recipeService
				.suggestions(title.trim(), initialData?.id)
				.then(setSimilarRecipes)
				.catch(() => setSimilarRecipes([]))
		}, 350)
		return () => window.clearTimeout(timer)
	}, [title, initialData?.id])
	const [showNutritionDetails, setShowNutritionDetails] = useState(false)
	const [activeSection, setActiveSection] = useState('general')

	// Macros manuales
	const [customMacros, setCustomMacros] = useState<CustomMacrosState>({
		customCalories: initialData?.customCalories,
		customProtein: initialData?.customProtein,
		customCarbs: initialData?.customCarbs,
		customFat: initialData?.customFat,
		customFiber: initialData?.customFiber,
	})

	// Macros calculados en tiempo real por el NutritionEditor (cooked states)
	const [liveNutrition, setLiveNutrition] = useState<{
		calories: number
		protein: number
		carbs: number
		fat: number
		fiber: number
	} | null>(null)

	const [ingredients, setIngredients] = useState<IngredientItem[]>(
		initialData?.ingredients.map((i, idx) => {
			const variant =
				i.variants?.find((v) => v.id === i.variantId) ||
				i.variants?.find((v) => v.isDefault) ||
				i.variants?.[0]
			return {
				id: `ing-${idx}`,
				name: capitalizeFirst(i.name),
				quantity: i.quantity ?? 0,
				unit: i.unit,
				purpose: i.purpose,
				isFromDatabase: true,
				databaseId: i.id,
				baseUnit: (i.ingredientBaseUnit || i.unit) as 'g' | 'ml' | undefined,
				conversions: i.conversions,
				variants: i.variants,
				variantId: i.variantId || variant?.id,
				variantName: i.variantName || variant?.name,
				cookedVariantId: i.cookedVariantId,
				cookedVariantName: i.cookedVariantName,
				calories: variant?.calories,
				protein: variant?.protein,
				carbs: variant?.carbs,
				fat: variant?.fat,
				fiber: variant?.fiber,
			}
		}) || []
	)

	// Separar componentes con una sola opción de receta (recetas directas) de los que tienen variantes
	const [includedRecipes, setIncludedRecipes] = useState<IncludedRecipe[]>(() => {
		if (!initialData?.components) return []

		// Receta incluida = 1 opción con recipeId/recipe y NO opcional
		return initialData.components
			.filter((c) => {
				const hasOneOption = c.options.length === 1
				const firstOption = c.options[0]
				const hasRecipeId = firstOption?.recipeId != null || firstOption?.recipe != null
				const isNotOptional = c.isOptional !== true
				return hasOneOption && hasRecipeId && isNotOptional
			})
			.map((c, idx) => ({
				id: `inc-${idx}`,
				recipeId: c.options[0].recipeId || c.options[0].recipe?.id || null,
				recipeName: capitalizeFirst(c.options[0].recipe?.title || c.name),
				servings: c.options[0].recipeServings || 1,
			}))
	})

	const [components, setComponents] = useState<CreateComponentData[]>(() => {
		if (!initialData?.components) return []
		// Variantes = más de una opción, O es opcional, O no tiene recipeId
		return initialData.components
			.filter((c) => {
				const hasOneOption = c.options.length === 1
				const firstOption = c.options[0]
				const hasRecipeId = firstOption?.recipeId != null || firstOption?.recipe != null
				const isNotOptional = c.isOptional !== true
				// Excluir los que son recetas incluidas (1 opción + recipeId + no opcional)
				const isIncludedRecipe = hasOneOption && hasRecipeId && isNotOptional
				return !isIncludedRecipe
			})
			.map((c) => ({
				name: capitalizeFirst(c.name),
				sortOrder: c.sortOrder,
				isOptional: c.isOptional,
				defaultEnabled: c.defaultEnabled,
				options: c.options.map((o) => {
					if (o.recipeId) {
						return {
							name: capitalizeFirst(o.name),
							isDefault: o.isDefault,
							recipeId: o.recipeId,
							recipeServings: o.recipeServings || 1,
						}
					} else {
						return {
							name: capitalizeFirst(o.name),
							isDefault: o.isDefault,
							ingredientName: capitalizeFirst(o.ingredient?.name || ''),
							ingredientId: o.ingredient?.id,
							ingredientBaseUnit: o.ingredient?.unit,
							ingredientVariants: o.ingredient?.variants,
							ingredientConversions: o.ingredient?.conversions,
							cookedVariantId: o.ingredient?.cookedVariantId,
							quantity: o.quantity || undefined,
							unit: o.unit || 'g',
						}
					}
				}),
			}))
	})

	// Los macros ya vienen calculados del backend en initialData.nutrition
	// No necesitamos buscar ingredientes al cargar

	// --- Convertir ingrediente fijo en grupo de opciones ---
	const handleConvertToGroup = (
		ing: IngredientItem,
		mode: 'mandatory' | 'optional-off' | 'optional-on'
	) => {
		// Quitar de ingredientes fijos
		setIngredients((prev) => prev.filter((i) => i.id !== ing.id))

		const isOptional = mode !== 'mandatory'
		const defaultEnabled = mode === 'optional-on'
		const groupName = mode === 'mandatory' ? `Tipo de ${ing.name.toLowerCase()}` : ing.name

		const newComponent: CreateComponentData = {
			name: capitalizeFirst(groupName),
			sortOrder: components.length,
			isOptional,
			defaultEnabled: isOptional ? defaultEnabled : undefined,
			options: [
				{
					name: ing.name,
					isDefault: true,
					ingredientName: ing.name,
					ingredientId: ing.databaseId,
					ingredientBaseUnit: ing.baseUnit,
					ingredientVariants: ing.variants,
					ingredientConversions: ing.conversions,
					cookedVariantId: ing.cookedVariantId,
					quantity: ing.quantity,
					unit: ing.unit,
				},
			],
		}
		setComponents((prev) => [...prev, newComponent])
	}

	// --- Añadir ingrediente fijo como nueva opción en un grupo existente ---
	const handleAddToGroup = (ing: IngredientItem, groupIndex: number) => {
		setIngredients((prev) => prev.filter((i) => i.id !== ing.id))
		setComponents((prev) => {
			const updated = [...prev]
			const comp = { ...updated[groupIndex] }
			comp.options = [
				...comp.options,
				{
					name: ing.name,
					isDefault: false,
					ingredientName: ing.name,
					ingredientId: ing.databaseId,
					ingredientBaseUnit: ing.baseUnit,
					ingredientVariants: ing.variants,
					ingredientConversions: ing.conversions,
					cookedVariantId: ing.cookedVariantId,
					quantity: ing.quantity,
					unit: ing.unit,
				},
			]
			updated[groupIndex] = comp
			return updated
		})
	}

	// --- Convertir grupo de opciones de vuelta a ingrediente fijo ---
	const handleConvertToFixed = (compIndex: number) => {
		const comp = components[compIndex]
		const opt = comp?.options[0]
		if (opt?.ingredientName) {
			const newIng: IngredientItem = {
				id: crypto.randomUUID(),
				name: opt.ingredientName,
				quantity: opt.quantity ?? 100,
				unit: opt.unit ?? 'g',
				isFromDatabase: !!opt.ingredientId,
				databaseId: opt.ingredientId,
				variants: opt.ingredientVariants,
				conversions: opt.ingredientConversions,
				cookedVariantId: opt.cookedVariantId ?? undefined,
			}
			setIngredients((prev) => [...prev, newIng])
		}
		setComponents((prev) => prev.filter((_, i) => i !== compIndex))
	}

	// --- Detección de duplicados entre ingredientes fijos y opciones ---
	const normalizedFixedIngredientNames = useMemo(
		() => [...new Set(ingredients.map((i) => normalizeText(i.name)).filter(Boolean))],
		[ingredients]
	)

	const duplicateIngredients = useMemo(() => {
		const fixedNames = new Set(normalizedFixedIngredientNames)
		const found: string[] = []
		for (const comp of components) {
			for (const opt of comp.options) {
				const optName = opt.ingredientName || ''
				if (optName && fixedNames.has(normalizeText(optName))) {
					found.push(opt.ingredientName!)
				}
			}
		}
		return [...new Set(found)]
	}, [normalizedFixedIngredientNames, components])

	// --- Validación del formulario ---
	const [formErrors, setFormErrors] = useState<FormErrors>({})
	const [submitted, setSubmitted] = useState(false)
	const titleRef = useRef<HTMLDivElement>(null)
	const ingredientsSectionRef = useRef<HTMLDivElement>(null)
	const componentsSectionRef = useRef<HTMLDivElement>(null)

	// Re-validar en tiempo real una vez que el usuario ha intentado enviar el formulario
	useEffect(() => {
		if (!submitted) return
		const errors: FormErrors = {}
		if (!title.trim()) {
			errors.title = t('recipes.errTitleRequired')
		}
		if (servings < 1) {
			errors.servings = t('recipes.errServingsMin')
		}
		const validIngs = ingredients.filter((i) => i.name.trim() !== '')
		const validComps = components.filter((c) => c.name.trim() !== '' && c.options.length > 0)
		const validIncs = includedRecipes.filter((r) => r.recipeId)
		if (validIngs.length === 0 && validComps.length === 0 && validIncs.length === 0) {
			errors.ingredients = t('recipes.errAtLeastOneIngredient')
		}
		const ingItemErrors: Record<string, string> = {}
		validIngs.forEach((ing) => {
			if (ing.quantity <= 0) {
				ingItemErrors[ing.id] = t('recipes.errIngredientQuantityMin')
			}
		})
		if (Object.keys(ingItemErrors).length > 0) {
			errors.ingredientItems = ingItemErrors
		}
		const hasMandatoryUnderTwo = components.some(
			(c) =>
				!c.isOptional && c.options.filter((o) => o.ingredientName?.trim() || o.recipeId).length < 2
		)
		if (hasMandatoryUnderTwo) {
			errors.components = t('recipes.errMandatoryGroupNeedsMoreOptions')
		}
		setFormErrors(errors)
	}, [submitted, title, servings, ingredients, components, includedRecipes, t])

	const nutritionSummary = useMemo<NutritionSummary>(() => {
		let calories = 0,
			protein = 0,
			carbs = 0,
			fat = 0,
			fiber = 0
		let hasData = false

		for (const ing of ingredients) {
			const hasNutrition =
				ing.calories != null ||
				ing.protein != null ||
				ing.carbs != null ||
				ing.fat != null ||
				ing.fiber != null

			if (hasNutrition) {
				hasData = true
				const factor = getQuantityFactor(ing.unit, ing.quantity)
				calories += (ing.calories || 0) * factor
				protein += (ing.protein || 0) * factor
				carbs += (ing.carbs || 0) * factor
				fat += (ing.fat || 0) * factor
				fiber += (ing.fiber || 0) * factor
			}
		}

		return {
			calories: Math.round(calories),
			protein: Math.round(protein * 10) / 10,
			carbs: Math.round(carbs * 10) / 10,
			fat: Math.round(fat * 10) / 10,
			fiber: Math.round(fiber * 10) / 10,
			hasData,
		}
	}, [ingredients])

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()

		// Validar el formulario antes de enviar
		setSubmitted(true)
		const errors: FormErrors = {}
		if (!title.trim()) {
			errors.title = t('recipes.errTitleRequired')
		}
		if (servings < 1) {
			errors.servings = t('recipes.errServingsMin')
		}
		const preValidIngs = ingredients.filter((i) => i.name.trim() !== '')
		const preValidComps = components.filter((c) => c.name.trim() !== '' && c.options.length > 0)
		const preValidIncs = includedRecipes.filter((r) => r.recipeId)
		if (preValidIngs.length === 0 && preValidComps.length === 0 && preValidIncs.length === 0) {
			errors.ingredients = t('recipes.errAtLeastOneIngredient')
		}
		const ingItemErrors: Record<string, string> = {}
		preValidIngs.forEach((ing) => {
			if (ing.quantity <= 0) {
				ingItemErrors[ing.id] = t('recipes.errIngredientQuantityMin')
			}
		})
		if (Object.keys(ingItemErrors).length > 0) {
			errors.ingredientItems = ingItemErrors
		}
		const hasMandatoryUnderTwo = components.some(
			(c) =>
				!c.isOptional && c.options.filter((o) => o.ingredientName?.trim() || o.recipeId).length < 2
		)
		if (hasMandatoryUnderTwo) {
			errors.components = t('recipes.errMandatoryGroupNeedsMoreOptions')
		}
		setFormErrors(errors)

		if (Object.keys(errors).length > 0) {
			// Cambiar al tab de receta para que los errores sean visibles
			// Desplazar al primer error visible (timeout mayor para dar tiempo al tab switch)
			setTimeout(() => {
				if (errors.components && componentsSectionRef.current) {
					componentsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
				} else {
					const firstError = document.querySelector<HTMLElement>('.field-error, .section-error')
					if (firstError) {
						firstError.scrollIntoView({ behavior: 'smooth', block: 'center' })
					}
				}
			}, 120)
			return
		}

		const validIngredients = preValidIngs

		// Convertir recetas incluidas a componentes (con una sola opción)
		const includedAsComponents: CreateComponentData[] = includedRecipes
			.filter((r) => r.recipeId)
			.map((r, idx) => ({
				name: r.recipeName,
				sortOrder: idx,
				isOptional: false,
				options: [
					{
						name: r.recipeName,
						isDefault: true,
						recipeId: r.recipeId!,
						recipeServings: r.servings,
					},
				],
			}))

		// Componentes con variantes — eliminar opciones vacías antes de guardar
		const validComponents = components
			.map((c) => ({
				...c,
				options: c.options.filter((o) => o.ingredientName?.trim() || o.recipeId),
			}))
			.filter((c) => c.name.trim() !== '' && c.options.length > 0)

		// Combinar todos los componentes
		const allComponents = [...includedAsComponents, ...validComponents]

		// Guardar conversiones pendientes antes de enviar la receta
		for (const ing of validIngredients) {
			const hasPendingConversions = ing.pendingConversions && ing.pendingConversions.length > 0
			const hasPendingVariants = ing.pendingVariants && ing.pendingVariants.length > 0
			if (!hasPendingConversions && !hasPendingVariants) continue
			try {
				let dbId = ing.databaseId
				if (!dbId) {
					const variantPayload = hasPendingVariants
						? ing.pendingVariants!.map((pv, idx) => {
								const name = pv.name || (idx === 0 ? 'Crudo' : `Estado ${idx + 1}`)
								const isSelected = ing.variantName ? name === ing.variantName : idx === 0
								return {
									name,
									isDefault: isSelected,
									calories: pv.calories,
									protein: pv.protein,
									carbs: pv.carbs,
									fat: pv.fat,
									fiber: pv.fiber,
								}
							})
						: undefined
					const created = await api.post<{ id: number; unit: string }>('/ingredients', {
						name: ing.name,
						unit: ing.baseUnit || 'g',
						...(variantPayload ? { variants: variantPayload } : {}),
					})
					dbId = created.id
				}
				if (hasPendingConversions) {
					for (const conv of ing.pendingConversions!) {
						await api.post(`/ingredients/${dbId}/conversions`, {
							unitName: conv.unitName,
							gramsPerUnit: conv.gramsPerUnit,
						})
					}
				}
			} catch (error) {
				console.error('Error saving pending data:', error)
			}
		}

		onSubmit({
			title,
			description: description || undefined,
			instructions: steps.length > 0 ? steps.join('\n---\n') : undefined,
			imageUrl: imageUrl || undefined,
			cookTimeMinutes: cookTimeMinutes > 0 ? cookTimeMinutes : undefined,
			difficulty: difficulty || undefined,
			servings,
			isPublic,
			defaultLocation: defaultLocation || undefined,
			ingredients: validIngredients.map((i, index) => ({
				name: i.name,
				quantity: i.quantity,
				unit: i.unit,
				variantId: i.variantId || undefined,
				cookedVariantId: i.cookedVariantId || undefined,
				purpose: i.purpose?.trim() || undefined,
				sortOrder: index,
			})),
			components: allComponents,
			// Macros manuales
			customCalories: customMacros.customCalories,
			customProtein: customMacros.customProtein,
			customCarbs: customMacros.customCarbs,
			customFat: customMacros.customFat,
			customFiber: customMacros.customFiber,
		})
	}

	const displayNutrition = useMemo(() => {
		if (customMacros.customCalories != null) {
			return {
				calories: Math.round((customMacros.customCalories || 0) / servings),
				protein: Math.round(((customMacros.customProtein || 0) / servings) * 10) / 10,
				carbs: Math.round(((customMacros.customCarbs || 0) / servings) * 10) / 10,
				fat: Math.round(((customMacros.customFat || 0) / servings) * 10) / 10,
				fiber: Math.round(((customMacros.customFiber || 0) / servings) * 10) / 10,
			}
		}
		if (liveNutrition) {
			return {
				calories: Math.round(liveNutrition.calories / servings),
				protein: Math.round((liveNutrition.protein / servings) * 10) / 10,
				carbs: Math.round((liveNutrition.carbs / servings) * 10) / 10,
				fat: Math.round((liveNutrition.fat / servings) * 10) / 10,
				fiber: Math.round((liveNutrition.fiber / servings) * 10) / 10,
			}
		}
		if (initialData?.nutritionPerServing) {
			return initialData.nutritionPerServing
		}
		if (nutritionSummary.hasData) {
			return {
				calories: Math.round(nutritionSummary.calories / servings),
				protein: Math.round((nutritionSummary.protein / servings) * 10) / 10,
				carbs: Math.round((nutritionSummary.carbs / servings) * 10) / 10,
				fat: Math.round((nutritionSummary.fat / servings) * 10) / 10,
				fiber: Math.round((nutritionSummary.fiber / servings) * 10) / 10,
			}
		}
		return null
	}, [customMacros, liveNutrition, initialData, nutritionSummary, servings])

	const totalNutrition = useMemo(() => {
		if (customMacros.customCalories != null) {
			return {
				calories: customMacros.customCalories || 0,
				protein: customMacros.customProtein || 0,
				carbs: customMacros.customCarbs || 0,
				fat: customMacros.customFat || 0,
				fiber: customMacros.customFiber || 0,
			}
		}
		if (liveNutrition) {
			return liveNutrition
		}
		if (initialData?.nutrition) {
			return initialData.nutrition
		}
		if (nutritionSummary.hasData) {
			return {
				calories: nutritionSummary.calories,
				protein: nutritionSummary.protein,
				carbs: nutritionSummary.carbs,
				fat: nutritionSummary.fat,
				fiber: nutritionSummary.fiber,
			}
		}
		return null
	}, [customMacros, liveNutrition, initialData, nutritionSummary])

	// Preparar ingredientes y recetas para NutritionEditor
	const nutritionIngredients = useMemo(() => {
		const result: Array<{
			id: number
			name: string
			quantity: number
			unit: string
			variantId?: number | null
			variantName?: string
			cookedVariantId?: number | null
			cookedVariantName?: string
			variants?: (typeof ingredients)[0]['variants']
			baseUnit?: string
			conversions?: (typeof ingredients)[0]['conversions']
			source: 'direct' | 'component' | 'recipe'
			componentName?: string
			componentIndex?: number
			optionIndex?: number
			isRecipe?: boolean
			servings?: number
			isSelected?: boolean
		}> = []

		// Ingredientes directos
		ingredients.forEach((ing, idx) => {
			if (ing.name && ing.variants && ing.variants.length > 0) {
				result.push({
					id: ing.databaseId || idx,
					name: ing.name,
					quantity: ing.quantity,
					unit: ing.unit,
					variantId: ing.variantId,
					variantName: ing.variantName,
					cookedVariantId: ing.cookedVariantId,
					cookedVariantName: ing.cookedVariantName,
					variants: ing.variants,
					baseUnit: ing.baseUnit,
					conversions: ing.conversions,
					source: 'direct',
				})
			}
		})

		// Recetas incluidas
		includedRecipes.forEach((recipe) => {
			if (recipe.recipeId && recipe.recipeName) {
				result.push({
					id: recipe.recipeId,
					name: recipe.recipeName,
					quantity: recipe.servings,
					unit: 'raciones',
					source: 'recipe',
					isRecipe: true,
					servings: recipe.servings,
				})
			}
		})

		// Ingredientes de componentes/variantes - todas las opciones, marcando la seleccionada
		components.forEach((comp, compIdx) => {
			comp.options.forEach((opt, optIdx) => {
				if (opt.ingredientName && opt.ingredientVariants && opt.ingredientVariants.length > 0) {
					result.push({
						id: opt.ingredientId || 1000 + compIdx * 100 + optIdx,
						name: opt.ingredientName,
						quantity: opt.quantity || 100,
						unit: opt.unit || 'g',
						variantId: undefined,
						variantName: undefined,
						cookedVariantId: opt.cookedVariantId,
						cookedVariantName: undefined,
						variants: opt.ingredientVariants,
						conversions: opt.ingredientConversions,
						source: 'component',
						componentName: comp.name,
						componentIndex: compIdx,
						optionIndex: optIdx,
						isSelected: opt.isDefault || false,
					})
				}
			})
		})

		return result
	}, [ingredients, includedRecipes, components])

	const handleNutritionChange = (data: {
		ingredientUpdates: {
			index: number
			cookedVariantId: number | null
			source: 'direct' | 'component' | 'recipe'
			componentIndex?: number
			optionIndex?: number
		}[]
		customMacros: {
			customCalories?: number | null
			customProtein?: number | null
			customCarbs?: number | null
			customFat?: number | null
			customFiber?: number | null
		}
		calculatedNutrition?: {
			calories: number
			protein: number
			carbs: number
			fat: number
			fiber: number
		}
	}, meta?: { initial: boolean }) => {
		if (meta?.initial) {
			if (data.calculatedNutrition) setLiveNutrition(data.calculatedNutrition)
			return
		}
		const newIngredients = [...ingredients]
		const newComponents = [...components]

		// Contar ingredientes directos válidos para mapear el índice
		const validDirectIngredients = ingredients
			.map((ing, idx) => ({ ing, idx }))
			.filter(({ ing }) => ing.name && ing.variants && ing.variants.length > 0)

		for (const update of data.ingredientUpdates) {
			if (update.source === 'direct') {
				// Buscar el ingrediente directo por su posición en la lista filtrada
				const directItem = validDirectIngredients[update.index]
				if (directItem) {
					newIngredients[directItem.idx] = {
						...newIngredients[directItem.idx],
						cookedVariantId: update.cookedVariantId,
					}
				}
			} else if (
				update.source === 'component' &&
				update.componentIndex != null &&
				update.optionIndex != null
			) {
				// Actualizar la opción del componente
				if (newComponents[update.componentIndex]?.options[update.optionIndex]) {
					newComponents[update.componentIndex] = {
						...newComponents[update.componentIndex],
						options: newComponents[update.componentIndex].options.map((opt, i) =>
							i === update.optionIndex
								? { ...opt, cookedVariantId: update.cookedVariantId || undefined }
								: opt
						),
					}
				}
			}
		}

		setIngredients(newIngredients)
		setComponents(newComponents)
		setCustomMacros(data.customMacros)
		if (data.calculatedNutrition) {
			setLiveNutrition(data.calculatedNutrition)
		}
	}

	const formSignature = JSON.stringify({
		title,
		description,
		imageUrl,
		cookTimeMinutes,
		difficulty,
		steps,
		servings,
		isPublic,
		defaultLocation,
		ingredients,
		includedRecipes,
		components,
		customMacros,
	})
	const initialFormSignature = useRef(formSignature)
	const isDirty = formSignature !== initialFormSignature.current

	useEffect(() => {
		const sections = Array.from(document.querySelectorAll<HTMLElement>('[id^="recipe-form-"]'))
		const observer = new IntersectionObserver(
			(entries) => {
				const visible = entries
					.filter((entry) => entry.isIntersecting)
					.sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
				if (visible) setActiveSection(visible.target.id.replace('recipe-form-', ''))
			},
			{ rootMargin: '-96px 0px -58% 0px', threshold: [0.05, 0.25, 0.5] }
		)
		sections.forEach((section) => observer.observe(section))
		return () => observer.disconnect()
	}, [])

	useEffect(() => {
		if (!isDirty || loading) return
		const warnBeforeUnload = (event: BeforeUnloadEvent) => {
			event.preventDefault()
		}
		window.addEventListener('beforeunload', warnBeforeUnload)
		return () => window.removeEventListener('beforeunload', warnBeforeUnload)
	}, [isDirty, loading])

	const handleCancel = () => {
		if (!isDirty || window.confirm(t('recipes.unsavedChangesConfirm'))) onCancel()
	}

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
			const target = e.target as HTMLElement
			if (target.tagName !== 'BUTTON' || !target.classList.contains('btn-primary')) {
				e.preventDefault()
			}
		}
	}

	const stockSettings = thresholdConfig ? (
		<div className='form-group'>
			<p className='form-hint'>{t('recipes.minStockHint')}</p>
			<div className='threshold-form'>
				<input
					aria-label={t('recipes.minServings')}
					type='number'
					className='form-input form-input-sm'
					placeholder={t('recipes.minServings')}
					value={thresholdConfig.minServings}
					onChange={(e) => thresholdConfig.onChange(e.target.value)}
					min={0}
					step={1}
				/>
				<span className='threshold-unit'>{t('recipes.portionsUnit')}</span>
				<button
					type='button'
					className='btn btn-sm btn-primary'
					onClick={thresholdConfig.onSave}
					disabled={!thresholdConfig.minServings || Number(thresholdConfig.minServings) <= 0}>
					{t('recipes.saveThreshold')}
				</button>
				{thresholdConfig.hasThreshold && (
					<button
						type='button'
						className='btn btn-sm btn-outline btn-danger'
						onClick={thresholdConfig.onDelete}>
						{t('recipes.removeThreshold')}
					</button>
				)}
			</div>
		</div>
	) : typeof createMinServings !== 'undefined' ? (
		<div className='form-group'>
			<p className='form-hint'>{t('recipes.minStockHint')}</p>
			<div className='threshold-form'>
				<input
					aria-label={t('recipes.minServings')}
					type='number'
					className='form-input form-input-sm'
					placeholder={t('recipes.minServings')}
					value={createMinServings}
					onChange={(e) => onChangeCreateMinServings?.(e.target.value)}
					min={0}
					step={1}
				/>
				<span className='threshold-unit'>{t('recipes.portionsUnit')}</span>
			</div>
		</div>
	) : null

	return (
		<form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className='recipe-form'>
			{error && (
				<div
					className='error-message'
					style={{
						marginBottom: '1rem',
						padding: '1rem',
						background: 'var(--danger-light)',
						borderRadius: 'var(--radius-sm)',
					}}>
					{error}
				</div>
			)}
			{Object.keys(formErrors).length > 0 && (
				<div className='form-error-summary' role='alert' tabIndex={-1}>
					<strong>{t('recipes.validationSummary')}</strong>
					<ul>
						{formErrors.title && (
							<li>
								<button
									type='button'
									onClick={() =>
										titleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
									}>
									{formErrors.title}
								</button>
							</li>
						)}
						{formErrors.servings && <li>{formErrors.servings}</li>}
						{formErrors.ingredients && (
							<li>
								<button
									type='button'
									onClick={() =>
										ingredientsSectionRef.current?.scrollIntoView({
											behavior: 'smooth',
											block: 'start',
										})
									}>
									{formErrors.ingredients}
								</button>
							</li>
						)}
						{formErrors.components && (
							<li>
								<button
									type='button'
									onClick={() =>
										componentsSectionRef.current?.scrollIntoView({
											behavior: 'smooth',
											block: 'start',
										})
									}>
									{formErrors.components}
								</button>
							</li>
						)}
					</ul>
				</div>
			)}

			<div className='form-editor-layout'>
				<nav className='form-section-nav' aria-label={t('recipes.formSections')}>
					{[
						['general', t('recipes.formGeneral')],
						['details', t('recipes.formDetails')],
						['ingredients', t('recipes.formIngredients')],
						['components', t('recipes.componentsTitle')],
						['preparation', t('recipes.formPreparation')],
						['stock', t('recipes.minStock')],
						['nutrition', t('recipes.formNutrition')],
					].map(([id, label], index) => (
						<button
							type='button'
							key={id}
							className={activeSection === id ? 'active' : ''}
							onClick={() => {
								setActiveSection(id)
								document
									.getElementById(`recipe-form-${id}`)
									?.scrollIntoView({ behavior: 'smooth', block: 'start' })
							}}>
							<span>{index + 1}</span>
							{label}
						</button>
					))}
				</nav>
				<div className='form-editor-content'>
					<section id='recipe-form-general' className='form-section form-section--surface'>
						<h2 className='form-section-heading'>{t('recipes.formGeneral')}</h2>
						<div className={`form-group${formErrors.title ? ' has-error' : ''}`} ref={titleRef}>
							<label className='form-label' htmlFor='recipe-title'>
								{t('recipes.titleLabel')}
							</label>
							<input
								id='recipe-title'
								type='text'
								className='form-input'
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								placeholder={t('recipes.titlePlaceholder')}
							/>
							{formErrors.title && <p className='field-error'>{formErrors.title}</p>}
							{similarRecipes.length > 0 && (
								<div className='recipe-similar-warning' role='status'>
									<strong>{t('recipes.similarRecipesFound')}</strong>
									{similarRecipes.slice(0, 4).map((recipe) => (
										<Link key={recipe.id} to={`/recipes/${recipe.id}`} target='_blank'>
											{recipe.title} · {recipe.authorName || `#${recipe.userId}`}
										</Link>
									))}
									<small>{t('recipes.similarRecipesHint')}</small>
								</div>
							)}
						</div>

						<div className='form-group' role='group' aria-labelledby='recipe-description-label'>
							<label className='form-label' id='recipe-description-label'>
								{t('recipes.descriptionLabel')}
							</label>
							<MarkdownEditor
								value={description}
								onChange={setDescription}
								placeholder={t('recipes.descriptionPlaceholder')}
							/>
						</div>

						<div className='form-group'>
							<label className='form-label' htmlFor='recipe-image-url'>
								{t('recipes.imageUrlLabel')}
							</label>
							<p className='form-hint'>{t('recipes.imageUrlHint')}</p>
							<div className='image-url-input'>
								<input
									id='recipe-image-url'
									type='text'
									className='form-input'
									value={imageUrl}
									onChange={(e) => setImageUrl(e.target.value)}
									placeholder={t('recipes.imagePlaceholder')}
								/>
								<ImageUploadButton scope='recipes' onUploaded={setImageUrl} />
								{imageUrl && (
									<div className='image-preview'>
										<img
											src={thumbnail(imageUrl, 640)} loading='lazy' decoding='async'
											alt='Preview'
											onError={(e) => (e.currentTarget.style.display = 'none')}
										/>
									</div>
								)}
							</div>
						</div>
					</section>

					<section id='recipe-form-details' className='form-section form-section--surface'>
						<h2 className='form-section-heading'>{t('recipes.formDetails')}</h2>
						<div className='form-grid-2'>
							<div className={`form-group${formErrors.servings ? ' has-error' : ''}`}>
								<label className='form-label' htmlFor='recipe-servings'>
									{t('recipes.servingsLabel')}
								</label>
								<input
									id='recipe-servings'
									type='number'
									className='form-input'
									value={servings}
									onChange={(e) => setServings(parseInt(e.target.value) || 1)}
									min={1}
									max={100}
									style={{ width: '100px' }}
								/>
								{formErrors.servings && <p className='field-error'>{formErrors.servings}</p>}
							</div>

							<div className='form-group'>
								<label className='form-label' htmlFor='recipe-cook-time'>
									{t('recipes.timeLabel')}
								</label>
								<input
									id='recipe-cook-time'
									type='number'
									className='form-input'
									value={cookTimeMinutes || ''}
									onChange={(e) => setCookTimeMinutes(parseInt(e.target.value) || 0)}
									min={0}
									placeholder={t('recipes.timePlaceholder')}
								/>
							</div>

							<div className='form-group'>
								<label className='form-label' htmlFor='recipe-difficulty'>
									{t('recipes.difficultyLabel')}
								</label>
								<select
									id='recipe-difficulty'
									className='form-input'
									value={difficulty}
									onChange={(e) => setDifficulty(e.target.value)}>
									<option value=''>{t('recipes.difficultySelect')}</option>
									<option value='easy'>{t('recipes.difficultyEasy')}</option>
									<option value='medium'>{t('recipes.difficultyMedium')}</option>
									<option value='hard'>{t('recipes.difficultyHard')}</option>
								</select>
							</div>

							<div className='form-group'>
								<label className='form-label'>{t('recipes.visibilityLabel')}</label>
								<div className={`visibility-box ${isPublic ? 'is-public' : 'is-private'}`}>
									<label className='toggle-container'>
										<input
											aria-label={t('recipes.visibilityLabel')}
											type='checkbox'
											checked={isPublic}
											onChange={(e) => setIsPublic(e.target.checked)}
										/>
										<span className='toggle-slider'></span>
									</label>
									<span className='visibility-hint'>
										{isPublic ? t('recipes.publicHint') : t('recipes.privateHint')}
									</span>
								</div>
							</div>
						</div>
					</section>

					<section
						id='recipe-form-ingredients'
						className='form-section form-section--surface'
						ref={ingredientsSectionRef}>
						<h2 className='form-section-heading'>{t('recipes.formIngredients')}</h2>
						<p className='form-label'>{t('recipes.directIngredients')}</p>
						<p className='form-hint'>{t('recipes.directIngredientsHint')}</p>
						{formErrors.ingredients && <p className='section-error'>{formErrors.ingredients}</p>}
						{duplicateIngredients.length > 0 && (
							<div className='duplicate-ingredient-warning'>
								{duplicateIngredients.map((name) => (
									<p key={name}>⚠️ {t('recipes.duplicateIngredientWarning', { name })}</p>
								))}
							</div>
						)}
						<IngredientsList
							ingredients={ingredients}
							onChange={setIngredients}
							errors={formErrors.ingredientItems}
							onConvertToGroup={handleConvertToGroup}
							existingGroups={components
								.map((c, i) => ({ name: c.name, index: i }))
								.filter((g) => g.name.trim() !== '')}
							onAddToGroup={handleAddToGroup}
						/>
					</section>

					<section className='form-section form-section--surface form-section--secondary'>
						<label className='form-label'>{t('recipes.includedRecipes')}</label>
						<p className='form-hint'>{t('recipes.includedRecipesHint')}</p>
						<IncludedRecipes recipes={includedRecipes} onChange={setIncludedRecipes} />
					</section>

					<section
						id='recipe-form-components'
						className='form-section form-section--surface form-section--secondary'
						ref={componentsSectionRef}>
						<label className='form-label'>{t('recipes.optionalVariants')}</label>
						<p className='form-hint'>{t('recipes.optionalVariantsHint')}</p>
						{formErrors.components && <p className='section-error'>{formErrors.components}</p>}
						<ComponentsEditor
							components={components}
							onChange={setComponents}
							currentRecipeId={initialData?.id}
							fixedIngredientNames={normalizedFixedIngredientNames}
							onConvertToFixed={handleConvertToFixed}
							showErrors={!!formErrors.components}
						/>
					</section>

					<section id='recipe-form-preparation' className='form-section form-section--surface'>
						<h2 className='form-section-heading'>{t('recipes.formPreparation')}</h2>
						<p className='form-label'>{t('recipes.stepsLabel')}</p>
						<StepsList steps={steps} onChange={setSteps} />
					</section>

					<section id='recipe-form-stock' className='form-section form-section--surface'>
						<h2 className='form-section-heading'>
							{t('recipes.minStock')}{' '}
							{thresholdConfig?.hasThreshold && <span className='threshold-active'>✓</span>}
						</h2>
						<div className='form-grid-2'>
							<div>{stockSettings}</div>
							<div className='form-group'>
								<label className='form-label' htmlFor='recipe-location'>
									{t('recipes.saveInLabel')}
								</label>
								<select
									id='recipe-location'
									className='form-input'
									value={defaultLocation}
									onChange={(e) => setDefaultLocation(e.target.value)}>
									<option value=''>{t('recipes.noPreference')}</option>
									<option value='nevera'>{t('homePage.fridge')}</option>
									<option value='congelador'>{t('homePage.freezer')}</option>
									<option value='despensa'>{t('homePage.pantry')}</option>
								</select>
							</div>
						</div>
					</section>

					{displayNutrition && (
						<div className='form-section nutrition-summary'>
							<label className='form-label'>{t('recipes.nutritionPreview')}</label>
							<div className='nutrition-grid'>
								<div className='nutrition-item calories'>
									<span className='nutrition-value'>{displayNutrition.calories}</span>
									<span className='nutrition-label'>{t('recipes.kcalPerRation')}</span>
								</div>
								<div className='nutrition-item protein'>
									<span className='nutrition-value'>{displayNutrition.protein}g</span>
									<span className='nutrition-label'>{t('weekPlan.protein')}</span>
								</div>
								<div className='nutrition-item carbs'>
									<span className='nutrition-value'>{displayNutrition.carbs}g</span>
									<span className='nutrition-label'>{t('weekPlan.carbs')}</span>
								</div>
								<div className='nutrition-item fat'>
									<span className='nutrition-value'>{displayNutrition.fat}g</span>
									<span className='nutrition-label'>{t('weekPlan.fat')}</span>
								</div>
								<div className='nutrition-item fiber'>
									<span className='nutrition-value'>{displayNutrition.fiber}g</span>
									<span className='nutrition-label'>{t('fiber')}</span>
								</div>
							</div>
							{totalNutrition && servings > 1 && (
								<div
									className='nutrition-per-serving'
									style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#64748b' }}>
									{t('recipes.totalCalories', {
										servings,
										calories: totalNutrition.calories,
									})}
								</div>
							)}
						</div>
					)}
					<section id='recipe-form-nutrition' className='form-section form-section--surface'>
						<div className='nutrition-section-heading'>
							<div>
								<h2 className='form-section-heading'>{t('recipes.formNutrition')}</h2>
								<p className='form-hint'>{t('recipes.nutritionDetailsHint')}</p>
							</div>
							<button
								type='button'
								className='btn btn-outline'
								aria-expanded={showNutritionDetails}
								aria-controls='recipe-nutrition-details'
								onClick={() => setShowNutritionDetails((visible) => !visible)}>
								{showNutritionDetails
									? t('recipes.hideNutritionDetails')
									: t('recipes.showNutritionDetails')}
							</button>
						</div>
						{showNutritionDetails && (
							<div id='recipe-nutrition-details' className='nutrition-details-panel'>
								<NutritionEditor
									ingredients={nutritionIngredients}
									customMacros={customMacros}
									servings={servings}
									onChange={handleNutritionChange}
								/>
							</div>
						)}
					</section>
				</div>
			</div>

			<div className='form-actions'>
				<span className={`form-save-state${isDirty ? ' is-dirty' : ''}`}>
					{t(isDirty ? 'recipes.unsavedChanges' : 'recipes.noUnsavedChanges')}
				</span>
				<button type='button' className='btn btn-outline' onClick={handleCancel}>
					{t('cancel')}
				</button>
				<button type='submit' className='btn btn-primary' disabled={loading}>
					{loading
						? t('recipes.saving')
						: initialData
							? t('recipes.saveChanges')
							: t('recipes.createRecipe')}
				</button>
			</div>
		</form>
	)
}
