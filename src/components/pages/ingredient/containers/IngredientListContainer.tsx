import './IngredientListContainer.scss'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'

import { ShoppingCartIcon } from '@/components/shared/icons'
import { Pagination } from '@/components/shared/pagination/Pagination'
import { RecipeImportSourceModal } from '@/components/shared/recipe-import-modal/RecipeImportSourceModal'
import { RecipeJsonTextModal } from '@/components/shared/recipe-import-modal/RecipeJsonTextModal'
import { TagMultiSelect } from '@/components/shared/tag-multi-select/TagMultiSelect'
import { alertService, IngredientThreshold } from '@/services/alert'
import { authService } from '@/services/auth'
import { Ingredient, ingredientService, UpdateIngredientData } from '@/services/ingredient'
import { IngredientTag, ingredientTagService } from '@/services/ingredientExtras'
import { ProposeManyModal } from '../components/ProposeManyModal'
import { shoppingService } from '@/services/shopping'
import { storeService, UserStore } from '@/services/store'
import { useDialog } from '@/utils/dialog/DialogContext'
import { normalizeText } from '@/utils/normalize'
import { getStoredPageSize } from '@/utils/pagination/usePagination'

import { IngredientCard } from '../components/IngredientCard'
import { IngredientFormModal } from './IngredientFormModal'

// Opciones de ordenación disponibles
const SORT_OPTIONS = [
	'name',
	'createdAt',
	'updatedAt',
	'calories',
	'protein',
	'carbs',
	'fat',
	'fiber',
] as const
type SortField = (typeof SORT_OPTIONS)[number]

export function IngredientListContainer() {
	const { t } = useTranslation()
	const { confirm, toast } = useDialog()
	const currentUser = authService.getUser()
	const isAdmin = authService.isAdmin()
	const [ingredients, setIngredients] = useState<Ingredient[]>([])
	const [allThresholds, setAllThresholds] = useState<IngredientThreshold[]>([])
	const [loading, setLoading] = useState(true)
	const [total, setTotal] = useState(0)
	const [searchParams, setSearchParams] = useSearchParams()
	const [pageSize] = useState(() => getStoredPageSize('ingredients'))
	const [stores, setStores] = useState<UserStore[]>([])
	const [filtersOpen, setFiltersOpen] = useState(false)
	const [availableTags, setAvailableTags] = useState<IngredientTag[]>([])
	const [tagMap, setTagMap] = useState<
		Record<string, { id: number; name: string; color?: string | null }[]>
	>({})

	// Modales
	const [showCreateModal, setShowCreateModal] = useState(false)
	const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null)
	const [showImportSource, setShowImportSource] = useState(false)
	const [showImportText, setShowImportText] = useState(false)
	const [importText, setImportText] = useState('')
	const [importError, setImportError] = useState('')
	const importFileRef = useRef<HTMLInputElement>(null)
	const [pendingIngredientJson, setPendingIngredientJson] = useState('')
	const [tagReview, setTagReview] = useState<{
		conflicts: Array<{
			key: string
			importedName: string
			color?: string
			candidates: Array<{ id: number; name: string; color?: string | null }>
		}>
		resolutions: Record<
			string,
			{ tagId?: number; name?: string; color?: string; createNew?: boolean }
		>
	} | null>(null)
	const [reviewTags, setReviewTags] = useState<IngredientTag[]>([])
	const [tagSearches, setTagSearches] = useState<Record<string, string>>({})

	// Plan semanal
	const [weekPlanIngredient, setWeekPlanIngredient] = useState<Ingredient | null>(null)
	const [weekPlanQty, setWeekPlanQty] = useState<number>(100)
	const [weekPlanUnit, setWeekPlanUnit] = useState<string>('g')
	const [weekPlanDate, setWeekPlanDate] = useState<string>(
		() => new Date().toISOString().split('T')[0]
	)
	const [addingToWeekPlan, setAddingToWeekPlan] = useState(false)

	// Modo compra
	const [proposingMany, setProposingMany] = useState(false)
	const [shoppingMode, setShoppingMode] = useState(false)
	const [shoppingQuantities, setShoppingQuantities] = useState<Record<number, number>>({})
	const [dislikedIngredientIds, setDislikedIngredientIds] = useState<Set<number>>(new Set())

	// ── Leer filtros desde URL params ──
	const search = searchParams.get('q') || ''
	const currentPage = parseInt(searchParams.get('page') || '1', 10)
	const sortBy = (searchParams.get('sortBy') || 'name') as SortField
	const sortOrder = (searchParams.get('sortOrder') || 'asc') as 'asc' | 'desc'
	const filterLocation = searchParams.get('loc') || ''
	const filterStatus = searchParams.get('status') || ''
	const filterAuthorId = searchParams.get('author') ? Number(searchParams.get('author')) : null
	const filterHasNutrition = searchParams.get('hasNutr') === 'true'
	const filterMinCal = searchParams.get('minCal') ? Number(searchParams.get('minCal')) : undefined
	const filterMaxCal = searchParams.get('maxCal') ? Number(searchParams.get('maxCal')) : undefined
	const filterMinProt = searchParams.get('minProt')
		? Number(searchParams.get('minProt'))
		: undefined
	const filterMaxProt = searchParams.get('maxProt')
		? Number(searchParams.get('maxProt'))
		: undefined
	const filterMinCarbs = searchParams.get('minCarbs')
		? Number(searchParams.get('minCarbs'))
		: undefined
	const filterMaxCarbs = searchParams.get('maxCarbs')
		? Number(searchParams.get('maxCarbs'))
		: undefined
	const filterMinFat = searchParams.get('minFat') ? Number(searchParams.get('minFat')) : undefined
	const filterMaxFat = searchParams.get('maxFat') ? Number(searchParams.get('maxFat')) : undefined
	const filterTagIds = searchParams.get('tags')
		? searchParams
				.get('tags')!
				.split(',')
				.map(Number)
				.filter((n) => !isNaN(n) && n > 0)
		: []
	const showOnlyDisliked = searchParams.get('disliked') === 'true'

	// Estado local para inputs de texto/búsqueda (debounced)
	const [localSearch, setLocalSearch] = useState(search)
	const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	// Inputs locales para rangos numéricos (para evitar recargas en cada tecla)
	const [localMinCal, setLocalMinCal] = useState(searchParams.get('minCal') || '')
	const [localMaxCal, setLocalMaxCal] = useState(searchParams.get('maxCal') || '')
	const [localMinProt, setLocalMinProt] = useState(searchParams.get('minProt') || '')
	const [localMaxProt, setLocalMaxProt] = useState(searchParams.get('maxProt') || '')
	const [localMinCarbs, setLocalMinCarbs] = useState(searchParams.get('minCarbs') || '')
	const [localMaxCarbs, setLocalMaxCarbs] = useState(searchParams.get('maxCarbs') || '')
	const [localMinFat, setLocalMinFat] = useState(searchParams.get('minFat') || '')
	const [localMaxFat, setLocalMaxFat] = useState(searchParams.get('maxFat') || '')
	const numericDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	// ── Calcular cuántos filtros activos hay (excluyendo búsqueda y orden) ──
	const activeFilterCount = [
		filterLocation,
		filterStatus,
		filterAuthorId != null,
		filterHasNutrition,
		filterMinCal != null,
		filterMaxCal != null,
		filterMinProt != null,
		filterMaxProt != null,
		filterMinCarbs != null,
		filterMaxCarbs != null,
		filterMinFat != null,
		filterMaxFat != null,
		filterTagIds.length > 0,
		showOnlyDisliked,
	].filter(Boolean).length

	const loadThresholds = useCallback(async () => {
		try {
			const thresholds = await alertService.getIngredientThresholds()
			setAllThresholds(thresholds)
		} catch (error) {
			console.error('Error loading thresholds:', error)
		}
	}, [])

	const loadTags = useCallback(async () => {
		try {
			const tags = await ingredientTagService.getAll()
			setAvailableTags(tags)
		} catch (error) {
			console.error('Error loading tags:', error)
		}
	}, [])

	const loadStores = useCallback(async () => {
		try {
			const s = await storeService.getAll()
			setStores(s)
		} catch (error) {
			console.error('Error loading stores:', error)
		}
	}, [])

	const loadIngredients = useCallback(async () => {
		setLoading(true)
		try {
			const result = await ingredientService.getAllPaginated({
				page: currentPage,
				pageSize,
				search: normalizeText(search),
				sortBy,
				sortOrder,
				authorId: filterAuthorId,
				location: filterLocation || undefined,
				statusFilter: filterStatus || undefined,
				hasNutrition: filterHasNutrition || undefined,
				minCalories: filterMinCal,
				maxCalories: filterMaxCal,
				minProtein: filterMinProt,
				maxProtein: filterMaxProt,
				minCarbs: filterMinCarbs,
				maxCarbs: filterMaxCarbs,
				minFat: filterMinFat,
				maxFat: filterMaxFat,
				tagIds: filterTagIds.length > 0 ? filterTagIds : undefined,
				disliked: showOnlyDisliked || undefined,
			})
			setIngredients(result.data)
			setTotal(result.total)
			// Cargar tags de los ingredientes visibles
			if (result.data.length > 0) {
				ingredientTagService
					.getBulkTagAssignments(result.data.map((i) => i.id))
					.then(setTagMap)
					.catch(() => {})
			} else {
				setTagMap({})
			}
		} catch (error) {
			console.error('Error loading ingredients:', error)
		} finally {
			setLoading(false)
		}
	}, [
		currentPage,
		pageSize,
		search,
		sortBy,
		sortOrder,
		filterLocation,
		filterStatus,
		filterAuthorId,
		filterHasNutrition,
		filterMinCal,
		filterMaxCal,
		filterMinProt,
		filterMaxProt,
		filterMinCarbs,
		filterMaxCarbs,
		filterMinFat,
		filterMaxFat,
		showOnlyDisliked,
		// eslint-disable-next-line react-hooks/exhaustive-deps
		searchParams.get('tags'),
	])

	useEffect(() => {
		loadIngredients()
	}, [loadIngredients])

	useEffect(() => {
		loadThresholds()
	}, [loadThresholds])

	useEffect(() => {
		loadStores()
	}, [loadStores])

	useEffect(() => {
		loadTags()
	}, [loadTags])

	useEffect(() => {
		shoppingService
			.getDislikes()
			.then((items) =>
				setDislikedIngredientIds(
					new Set(items.filter((item) => item.type === 'ingredient').map((item) => item.id))
				)
			)
			.catch(() => {})
	}, [])

	// Sincronizar localSearch con URL
	useEffect(() => {
		setLocalSearch(search)
	}, [search])

	// Re-sincronizar modo compra cuando el usuario vuelve a la pestaña (datos obsoletos)
	useEffect(() => {
		if (!shoppingMode) return
		const handleVisibility = () => {
			if (document.visibilityState === 'visible') {
				syncShoppingQuantities().catch(() => {})
			}
		}
		document.addEventListener('visibilitychange', handleVisibility)
		return () => document.removeEventListener('visibilitychange', handleVisibility)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [shoppingMode])

	// ── Helpers para actualizar URL params ──
	const updateParam = (key: string, value: string | null) => {
		setSearchParams(
			(prev) => {
				const p = new URLSearchParams(prev)
				if (value) p.set(key, value)
				else p.delete(key)
				p.set('page', '1')
				return p
			},
			{ replace: true }
		)
	}

	const [authors, setAuthors] = useState<{ id: number; name: string }[]>([])
	useEffect(() => {
		ingredientService
			.getAuthors()
			.then(setAuthors)
			.catch(() => setAuthors([]))
	}, [])

	const handleSearchChange = (value: string) => {
		setLocalSearch(value)
		if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
		searchDebounceRef.current = setTimeout(() => {
			updateParam('q', value || null)
		}, 300)
	}

	const handleSortBy = (field: SortField) => {
		setSearchParams(
			(prev) => {
				const p = new URLSearchParams(prev)
				const currentSortBy = (p.get('sortBy') || 'name') as SortField
				const currentSortOrder = (p.get('sortOrder') || 'asc') as 'asc' | 'desc'
				if (currentSortBy === field) {
					// Invertir orden si se pulsa el mismo campo
					p.set('sortOrder', currentSortOrder === 'asc' ? 'desc' : 'asc')
				} else {
					p.set('sortBy', field)
					p.set('sortOrder', field === 'name' ? 'asc' : 'desc')
				}
				p.set('page', '1')
				return p
			},
			{ replace: true }
		)
	}

	// Debounce para campos numéricos: actualiza URL solo después de 600ms sin escribir
	const scheduleNumericUpdate = (updates: Record<string, string>) => {
		if (numericDebounceRef.current) clearTimeout(numericDebounceRef.current)
		numericDebounceRef.current = setTimeout(() => {
			setSearchParams(
				(prev) => {
					const p = new URLSearchParams(prev)
					for (const [key, val] of Object.entries(updates)) {
						if (val) p.set(key, val)
						else p.delete(key)
					}
					p.set('page', '1')
					return p
				},
				{ replace: true }
			)
		}, 600)
	}

	const handleClearFilters = () => {
		setLocalMinCal('')
		setLocalMaxCal('')
		setLocalMinProt('')
		setLocalMaxProt('')
		setLocalMinCarbs('')
		setLocalMaxCarbs('')
		setLocalMinFat('')
		setLocalMaxFat('')
		setSearchParams(
			(prev) => {
				const p = new URLSearchParams(prev)
				;[
					'loc',
					'status',
					'author',
					'hasNutr',
					'minCal',
					'maxCal',
					'minProt',
					'maxProt',
					'minCarbs',
					'maxCarbs',
					'minFat',
					'maxFat',
					'tags',
					'disliked',
				].forEach((k) => p.delete(k))
				p.set('page', '1')
				return p
			},
			{ replace: true }
		)
	}

	const handleTagToggle = (tagId: number) => {
		const current = filterTagIds
		const next = current.includes(tagId)
			? current.filter((id) => id !== tagId)
			: [...current, tagId]
		setSearchParams(
			(prev) => {
				const p = new URLSearchParams(prev)
				if (next.length > 0) p.set('tags', next.join(','))
				else p.delete('tags')
				p.set('page', '1')
				return p
			},
			{ replace: true }
		)
	}

	const handleUpdate = async (id: number, data: UpdateIngredientData) => {
		try {
			await ingredientService.update(id, data)
			await loadIngredients()
			toast.success(t('ingredients.updated'))
		} catch (error) {
			toast.error(t('ingredients.updateError'))
		}
	}

	const handleDelete = async (id: number) => {
		const confirmed = await confirm({
			title: t('ingredients.deleteTitle'),
			message: t('ingredients.deleteConfirm'),
			confirmText: t('delete'),
			type: 'danger',
		})
		if (!confirmed) return

		try {
			await ingredientService.delete(id)
			setIngredients((prev) => prev.filter((ing) => ing.id !== id))
			setTotal((prev) => prev - 1)
			toast.success(t('ingredients.deleted'))
		} catch (error) {
			toast.error(t('ingredients.deleteError'))
		}
	}

	// Calcula cantidad en unidad base equivalente a 1 unidad preferida (o 1 unidad base si no hay preferida)
	const computeShoppingAdd = (ingredient: Ingredient): { quantity: number; unit: string } => {
		const unit = ingredient.unit
		let quantity = 1
		if (ingredient.preferredUnit) {
			const conv = (ingredient.conversions ?? []).find(
				(c) => c.unitName.toLowerCase() === ingredient.preferredUnit!.toLowerCase()
			)
			if (conv && conv.gramsPerUnit > 0) {
				quantity = conv.gramsPerUnit
			}
		}
		return { quantity, unit }
	}

	const handleAddToShopping = async (ingredient: Ingredient) => {
		if (dislikedIngredientIds.has(ingredient.id)) {
			const proceed = await confirm({
				title: t('ingredients.dislikedWarningTitle'),
				message: t('ingredients.dislikedWarning', { name: ingredient.name }),
				confirmText: t('ingredients.buyAnyway'),
				type: 'warning',
			})
			if (!proceed) return
		}
		const { quantity, unit } = computeShoppingAdd(ingredient)
		try {
			await shoppingService.addManualItems([{ ingredientId: ingredient.id, quantity, unit }])
			toast.success(t('ingredients.addedToShopping'))
		} catch {
			toast.error(t('ingredients.addToShoppingError'))
		}
	}

	const handleToggleDislike = async (ingredient: Ingredient) => {
		const isDisliked = dislikedIngredientIds.has(ingredient.id)
		try {
			if (isDisliked) {
				await shoppingService.removeDislike('ingredient', ingredient.id)
			} else {
				await shoppingService.markIngredientDisliked(ingredient.id)
			}
			setDislikedIngredientIds((current) => {
				const next = new Set(current)
				if (isDisliked) next.delete(ingredient.id)
				else next.add(ingredient.id)
				return next
			})
			if (showOnlyDisliked && isDisliked) {
				await loadIngredients()
			}
			toast.success(t(isDisliked ? 'ingredients.dislikedRemoved' : 'ingredients.dislikedSaved'))
		} catch {
			toast.error(t('ingredients.dislikedError'))
		}
	}

	// ── Handlers modo compra ──────────────────────────────────

	// Carga cantidades desde la lista de la compra y las sincroniza con shoppingQuantities
	const syncShoppingQuantities = async () => {
		const list = await shoppingService.getShoppingList()
		// Ignorar los ingredientes que el usuario excluyó en la lista de la compra
		const storedExcluded = localStorage.getItem('shopping_excluded')
		const excludedIds = new Set<number>(
			storedExcluded ? (JSON.parse(storedExcluded) as number[]) : []
		)
		const updated: Record<number, number> = {}
		for (const item of list) {
			if (item.totalQuantity > 0 && !excludedIds.has(item.ingredientId)) {
				const qty =
					item.preferredUnit && item.preferredQuantity != null && item.preferredQuantity > 0
						? Math.max(1, item.preferredQuantity)
						: 1
				updated[item.ingredientId] = qty
			}
		}
		setShoppingQuantities(updated)
	}

	const handleToggleShoppingMode = async () => {
		if (!shoppingMode) {
			try {
				await syncShoppingQuantities()
			} catch {
				setShoppingQuantities({})
			}
			setShoppingMode(true)
		} else {
			setShoppingMode(false)
			setShoppingQuantities({})
		}
	}

	const handleShoppingAdd = async (ingredient: Ingredient) => {
		if (dislikedIngredientIds.has(ingredient.id)) {
			const proceed = await confirm({
				title: t('ingredients.dislikedWarningTitle'),
				message: t('ingredients.dislikedWarning', { name: ingredient.name }),
				confirmText: t('ingredients.buyAnyway'),
				type: 'warning',
			})
			if (!proceed) return
		}
		const { quantity, unit } = computeShoppingAdd(ingredient)
		try {
			await shoppingService.addManualItems([{ ingredientId: ingredient.id, quantity, unit }])
			setShoppingQuantities((prev) => ({ ...prev, [ingredient.id]: 1 }))
		} catch {
			toast.error(t('ingredients.addToShoppingError'))
		}
	}

	const handleShoppingIncrement = async (ingredient: Ingredient) => {
		const { quantity, unit } = computeShoppingAdd(ingredient)
		try {
			await shoppingService.addManualItems([{ ingredientId: ingredient.id, quantity, unit }])
			setShoppingQuantities((prev) => ({
				...prev,
				[ingredient.id]: (prev[ingredient.id] || 0) + 1,
			}))
		} catch {
			toast.error(t('ingredients.addToShoppingError'))
		}
	}

	const handleShoppingRemove = (ingredient: Ingredient) => {
		setShoppingQuantities((prev) => {
			const current = prev[ingredient.id] || 0
			if (current <= 1) {
				const next = { ...prev }
				delete next[ingredient.id]
				return next
			}
			return { ...prev, [ingredient.id]: current - 1 }
		})
	}

	const handleOpenAddToWeekPlan = (ingredient: Ingredient) => {
		setWeekPlanIngredient(ingredient)
		setWeekPlanQty(100)
		setWeekPlanUnit(ingredient.unit)
		setWeekPlanDate(new Date().toISOString().split('T')[0])
	}

	const handleAddToWeekPlan = async () => {
		if (!weekPlanIngredient || weekPlanQty <= 0) return
		setAddingToWeekPlan(true)
		try {
			await shoppingService.addToWeekPlan({
				ingredientId: weekPlanIngredient.id,
				ingredientQty: weekPlanQty,
				ingredientUnit: weekPlanUnit,
				plannedDate: weekPlanDate,
			})
			toast.success(t('ingredients.addedToWeekPlan'))
			setWeekPlanIngredient(null)
		} catch {
			toast.error(t('ingredients.addToWeekPlanError'))
		} finally {
			setAddingToWeekPlan(false)
		}
	}

	const handleSaved = async () => {
		await loadIngredients()
		await loadThresholds()
		await loadStores()
	}

	const finishIngredientImport = async (result: { importedCount: number; skipped: string[] }) => {
		toast.success(t('ingredients.importedJson', { count: result.importedCount }))
		if (result.skipped.length > 0) {
			toast.info(t('ingredients.importSkipped', { names: result.skipped.join(', ') }))
		}
		await loadIngredients()
	}

	const beginIngredientImport = async (text: string) => {
		const review = await ingredientService.reviewImportJsonText(text)
		if (review.needsReview && review.conflicts.length > 0) {
			setPendingIngredientJson(text)
			setTagReview({ conflicts: review.conflicts, resolutions: {} })
			setReviewTags(await ingredientTagService.getAll())
			return false
		}
		await finishIngredientImport(await ingredientService.importJsonText(text))
		return true
	}

	const handleIngredientImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0]
		if (!file) return
		try {
			await beginIngredientImport(await file.text())
		} catch (error) {
			toast.error(error instanceof Error ? error.message : t('ingredients.importError'))
		} finally {
			event.target.value = ''
		}
	}

	const handleIngredientImportText = async () => {
		if (!importText.trim()) {
			setImportError(t('ingredients.importEmpty'))
			return
		}
		try {
			const completed = await beginIngredientImport(importText)
			if (completed) {
				setShowImportText(false)
				setImportText('')
				setImportError('')
			}
		} catch (error) {
			setImportError(error instanceof Error ? error.message : t('ingredients.importError'))
		}
	}

	const confirmTagReview = async () => {
		if (!tagReview) return
		if (tagReview.conflicts.some((conflict) => !tagReview.resolutions[conflict.key])) {
			toast.error(t('ingredients.tagReviewResolveAll'))
			return
		}
		try {
			await finishIngredientImport(
				await ingredientService.importJsonText(pendingIngredientJson, tagReview.resolutions)
			)
			setTagReview(null)
			setPendingIngredientJson('')
			setTagSearches({})
			setShowImportText(false)
			setImportText('')
		} catch (error) {
			toast.error(error instanceof Error ? error.message : t('ingredients.importError'))
		}
	}

	// Iconos de flecha según orden
	const sortArrow = sortOrder === 'asc' ? '↑' : '↓'

	return (
		<div className='ingredient-list-container'>
			<div className='page-header'>
				<h1 className='page-title'>{t('ingredients.title')}</h1>
				<div className='page-header-actions'>
					<button className='btn btn-outline' onClick={() => setShowImportSource(true)}>
						{t('ingredients.importJson')}
					</button>
					<button
						className={`btn${shoppingMode ? ' btn-primary' : ' btn-outline'} shopping-mode-toggle`}
						onClick={handleToggleShoppingMode}>
						<ShoppingCartIcon size={16} aria-hidden='true' />
						{t('ingredients.shoppingMode')}
					</button>
					<button className='btn btn-outline' onClick={() => setProposingMany(true)}>
						{t('ingredients.proposeMany')}
					</button>
					<button className='btn btn-primary' onClick={() => setShowCreateModal(true)}>
						{t('ingredients.new')}
					</button>
				</div>
			</div>

			<RecipeImportSourceModal
				isOpen={showImportSource}
				onClose={() => setShowImportSource(false)}
				onImportFromFile={() => importFileRef.current?.click()}
				onImportFromText={() => setShowImportText(true)}
				title={t('ingredients.importSourceTitle')}
			/>
			<RecipeJsonTextModal
				isOpen={showImportText}
				value={importText}
				error={importError}
				onChange={(value) => {
					setImportText(value)
					setImportError('')
				}}
				onClose={() => {
					setShowImportText(false)
					setImportError('')
				}}
				onSubmit={handleIngredientImportText}
				title={t('ingredients.importTextTitle')}
				placeholder={t('ingredients.importTextPlaceholder')}
				actionLabel={t('ingredients.importAction')}
			/>
			<input
				ref={importFileRef}
				type='file'
				accept='.json,application/json'
				onChange={handleIngredientImportFile}
				style={{ display: 'none' }}
			/>

			{tagReview && (
				<div className='modal-overlay' onClick={() => setTagReview(null)}>
					<div className='modal-card' onClick={(event) => event.stopPropagation()}>
						<h3>{t('ingredients.tagReviewTitle')}</h3>
						<p className='text-muted'>{t('ingredients.tagReviewDescription')}</p>
						{tagReview.conflicts.map((conflict) => {
							const search = tagSearches[conflict.key] ?? ''
							const normalizedSearch = normalizeText(search)
							const options = (
								normalizedSearch
									? reviewTags.filter((tag) => normalizeText(tag.name).includes(normalizedSearch))
									: conflict.candidates
							).slice(0, 10)
							const selected = tagReview.resolutions[conflict.key]
							return (
								<div key={conflict.key} className='form-group' style={{ marginTop: '1rem' }}>
									<label className='form-label'>
										{t('ingredients.tagReviewImported')}: <strong>{conflict.importedName}</strong>
									</label>
									<input
										className='form-input'
										value={search}
										onChange={(event) =>
											setTagSearches((previous) => ({
												...previous,
												[conflict.key]: event.target.value,
											}))
										}
										placeholder={t('ingredients.tagReviewSearch')}
									/>
									<div
										style={{
											display: 'flex',
											flexWrap: 'wrap',
											gap: '0.5rem',
											marginTop: '0.5rem',
										}}>
										{options.map((tag) => (
											<button
												key={tag.id}
												type='button'
												className={`btn btn-sm ${selected?.tagId === tag.id ? 'btn-primary' : 'btn-outline'}`}
												onClick={() =>
													setTagReview((previous) =>
														previous
															? {
																	...previous,
																	resolutions: {
																		...previous.resolutions,
																		[conflict.key]: { tagId: tag.id },
																	},
																}
															: previous
													)
												}>
												{tag.name}
											</button>
										))}
										<button
											type='button'
											className={`btn btn-sm ${selected?.createNew ? 'btn-primary' : 'btn-outline'}`}
											onClick={() => {
												const name = search.trim() || conflict.importedName
												setTagReview((previous) =>
													previous
														? {
																...previous,
																resolutions: {
																	...previous.resolutions,
																	[conflict.key]: {
																		createNew: true,
																		name,
																		color: conflict.color,
																	},
																},
															}
														: previous
												)
											}}>
											{t('ingredients.tagReviewCreate', {
												name: search.trim() || conflict.importedName,
											})}
										</button>
									</div>
								</div>
							)
						})}
						<div className='modal-actions'>
							<button className='btn btn-outline' onClick={() => setTagReview(null)}>
								{t('cancel')}
							</button>
							<button className='btn btn-primary' onClick={confirmTagReview}>
								{t('ingredients.tagReviewConfirm')}
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Modal creacion */}
			<IngredientFormModal
				isOpen={showCreateModal}
				onClose={() => setShowCreateModal(false)}
				onSaved={handleSaved}
			/>

			{/* Modal edicion */}
			<IngredientFormModal
				isOpen={!!editingIngredient}
				onClose={() => setEditingIngredient(null)}
				onSaved={handleSaved}
				ingredient={editingIngredient}
				autoSaveOnClose
				thresholdData={
					editingIngredient
						? (allThresholds.find((th) => th.ingredientId === editingIngredient.id) ?? null)
						: null
				}
			/>

			{/* ── Barra de búsqueda + controles ── */}
			<div className='search-and-controls'>
				<input
					type='text'
					className='form-input search-input'
					placeholder={t('ingredients.searchPlaceholder')}
					value={localSearch}
					onChange={(e) => handleSearchChange(e.target.value)}
				/>

				{/* Ordenar por (pills rápidas) */}
				<div className='sort-pills'>
					{SORT_OPTIONS.map((field) => (
						<button
							key={field}
							className={`sort-pill${sortBy === field ? ' active' : ''}`}
							onClick={() => handleSortBy(field)}>
							{t(`ingredients.sortBy.${field}`)}
							{sortBy === field && <span className='sort-arrow'>{sortArrow}</span>}
						</button>
					))}
				</div>

				{/* Botón de filtros avanzados */}
				<button
					className={`btn btn-outline filter-toggle-btn${filtersOpen ? ' active' : ''}`}
					onClick={() => setFiltersOpen((o) => !o)}>
					{t('ingredients.filters')}
					{activeFilterCount > 0 && <span className='filter-badge'>{activeFilterCount}</span>}
				</button>
			</div>

			{/* ── Panel de filtros avanzados ── */}
			{filtersOpen && (
				<div className='filter-panel'>
					<div className='filter-group filter-group--full'>
						<label className='filter-checkbox'>
							<input
								type='checkbox'
								checked={showOnlyDisliked}
								onChange={(event) => updateParam('disliked', event.target.checked ? 'true' : null)}
							/>
							{t('ingredients.onlyDisliked')}
						</label>
					</div>
					<div className='filter-grid'>
						{/* Ubicación */}
						<div className='filter-group'>
							<label className='filter-label'>{t('ingredients.filterLocation')}</label>
							<select
								className='form-input'
								value={filterLocation}
								onChange={(e) => updateParam('loc', e.target.value || null)}>
								<option value=''>{t('ingredients.filterAll')}</option>
								<option value='nevera'>{t('homePage.fridge')}</option>
								<option value='congelador'>{t('homePage.freezer')}</option>
								<option value='despensa'>{t('homePage.pantry')}</option>
							</select>
						</div>

						{/* Visibilidad */}
						<div className='filter-group'>
							<label className='filter-label'>{t('ingredients.filterVisibility')}</label>
							<select
								className='form-input'
								value={filterStatus}
								onChange={(e) => updateParam('status', e.target.value || null)}>
								<option value=''>{t('ingredients.filterAll')}</option>
								<option value='GLOBAL'>{t('ingredients.filterGlobal')}</option>
								<option value='PRIVATE'>{t('ingredients.filterPrivate')}</option>
								<option value='PENDING'>{t('ingredients.filterPending')}</option>
								<option value='REJECTED'>{t('ingredients.filterRejected')}</option>
							</select>
						</div>

						{/* Alcance por usuario: todos los visibles o solo los creados por mí */}
						{currentUser && (
							<div className='filter-group'>
								<label className='filter-label'>{t('ingredients.filterAuthor')}</label>
								<select
									className='form-input'
									value={filterAuthorId ?? ''}
									onChange={(e) => updateParam('author', e.target.value || null)}>
									<option value=''>{t('ingredients.authorAll')}</option>
									<option value={currentUser.id}>{t('ingredients.authorMine')}</option>
									{authors
										.filter((author) => author.id !== currentUser.id)
										.map((author) => (
											<option key={author.id} value={author.id}>
												{author.name}
											</option>
										))}
									<option value='0'>{t('ingredients.authorUnknown')}</option>
								</select>
							</div>
						)}

						{/* Tiene macros */}
						<div className='filter-group filter-group--check'>
							<label className='filter-check-label'>
								<input
									type='checkbox'
									checked={filterHasNutrition}
									onChange={(e) => updateParam('hasNutr', e.target.checked ? 'true' : null)}
								/>
								{t('ingredients.filterHasNutrition')}
							</label>
						</div>

						{/* Calorías */}
						<div className='filter-group filter-group--range'>
							<label className='filter-label'>
								{t('ingredients.filterCalories')} (kcal/100
								{t('ingredients.filterPer100g')})
							</label>
							<div className='filter-range-inputs'>
								<input
									type='number'
									className='form-input'
									placeholder={t('ingredients.filterMin')}
									min={0}
									value={localMinCal}
									onChange={(e) => {
										setLocalMinCal(e.target.value)
										scheduleNumericUpdate({
											minCal: e.target.value,
											maxCal: localMaxCal,
										})
									}}
								/>
								<span className='filter-range-sep'>–</span>
								<input
									type='number'
									className='form-input'
									placeholder={t('ingredients.filterMax')}
									min={0}
									value={localMaxCal}
									onChange={(e) => {
										setLocalMaxCal(e.target.value)
										scheduleNumericUpdate({
											minCal: localMinCal,
											maxCal: e.target.value,
										})
									}}
								/>
							</div>
						</div>

						{/* Proteínas */}
						<div className='filter-group filter-group--range'>
							<label className='filter-label'>
								{t('ingredients.filterProtein')} (g/100
								{t('ingredients.filterPer100g')})
							</label>
							<div className='filter-range-inputs'>
								<input
									type='number'
									className='form-input'
									placeholder={t('ingredients.filterMin')}
									min={0}
									value={localMinProt}
									onChange={(e) => {
										setLocalMinProt(e.target.value)
										scheduleNumericUpdate({
											minProt: e.target.value,
											maxProt: localMaxProt,
										})
									}}
								/>
								<span className='filter-range-sep'>–</span>
								<input
									type='number'
									className='form-input'
									placeholder={t('ingredients.filterMax')}
									min={0}
									value={localMaxProt}
									onChange={(e) => {
										setLocalMaxProt(e.target.value)
										scheduleNumericUpdate({
											minProt: localMinProt,
											maxProt: e.target.value,
										})
									}}
								/>
							</div>
						</div>

						{/* Hidratos */}
						<div className='filter-group filter-group--range'>
							<label className='filter-label'>
								{t('ingredients.filterCarbs')} (g/100
								{t('ingredients.filterPer100g')})
							</label>
							<div className='filter-range-inputs'>
								<input
									type='number'
									className='form-input'
									placeholder={t('ingredients.filterMin')}
									min={0}
									value={localMinCarbs}
									onChange={(e) => {
										setLocalMinCarbs(e.target.value)
										scheduleNumericUpdate({
											minCarbs: e.target.value,
											maxCarbs: localMaxCarbs,
										})
									}}
								/>
								<span className='filter-range-sep'>–</span>
								<input
									type='number'
									className='form-input'
									placeholder={t('ingredients.filterMax')}
									min={0}
									value={localMaxCarbs}
									onChange={(e) => {
										setLocalMaxCarbs(e.target.value)
										scheduleNumericUpdate({
											minCarbs: localMinCarbs,
											maxCarbs: e.target.value,
										})
									}}
								/>
							</div>
						</div>

						{/* Grasas */}
						<div className='filter-group filter-group--range'>
							<label className='filter-label'>
								{t('ingredients.filterFat')} (g/100
								{t('ingredients.filterPer100g')})
							</label>
							<div className='filter-range-inputs'>
								<input
									type='number'
									className='form-input'
									placeholder={t('ingredients.filterMin')}
									min={0}
									value={localMinFat}
									onChange={(e) => {
										setLocalMinFat(e.target.value)
										scheduleNumericUpdate({
											minFat: e.target.value,
											maxFat: localMaxFat,
										})
									}}
								/>
								<span className='filter-range-sep'>–</span>
								<input
									type='number'
									className='form-input'
									placeholder={t('ingredients.filterMax')}
									min={0}
									value={localMaxFat}
									onChange={(e) => {
										setLocalMaxFat(e.target.value)
										scheduleNumericUpdate({
											minFat: localMinFat,
											maxFat: e.target.value,
										})
									}}
								/>
							</div>
						</div>

						{/* Tags */}
						{availableTags.length > 0 && (
							<div className='filter-group filter-group--tags filter-group--full'>
								<label className='filter-label'>{t('ingredients.filterTags')}</label>
								<TagMultiSelect
									tags={availableTags}
									includedIds={filterTagIds}
									searchPlaceholder={t('tags.searchPlaceholder')}
									onChange={(inc) => {
										setSearchParams(
											(prev) => {
												const p = new URLSearchParams(prev)
												if (inc.length > 0) p.set('tags', inc.join(','))
												else p.delete('tags')
												p.set('page', '1')
												return p
											},
											{ replace: true }
										)
									}}
								/>
							</div>
						)}
					</div>

					{activeFilterCount > 0 && (
						<div className='filter-actions'>
							<button className='btn btn-outline btn-sm' onClick={handleClearFilters}>
								{t('ingredients.filterClear')} ({activeFilterCount})
							</button>
						</div>
					)}
				</div>
			)}

			<div className='ingredient-stats'>
				<span>{t('ingredients.count', { count: total })}</span>
				{(sortBy !== 'name' || sortOrder !== 'asc') && (
					<span className='stats-sort-hint'>
						· {t(`ingredients.sortBy.${sortBy}`)} {sortArrow}
					</span>
				)}
			</div>

			{loading ? (
				<div className='loading'>{t('ingredients.loading')}</div>
			) : total === 0 ? (
				<div className='empty-state'>
					<p>{t('ingredients.noResults')}</p>
					{activeFilterCount > 0 && (
						<button className='btn btn-outline btn-sm' onClick={handleClearFilters}>
							{t('ingredients.filterClear')}
						</button>
					)}
				</div>
			) : (
				<>
					<div className={`ingredients-grid${shoppingMode ? ' shopping-mode' : ''}`}>
						{ingredients.map((ingredient) => (
							<IngredientCard
								key={ingredient.id}
								ingredient={ingredient}
								tags={tagMap[String(ingredient.id)] ?? []}
								thresholdData={
									allThresholds.find((th) => th.ingredientId === ingredient.id) ?? null
								}
								stores={stores
									.filter((s) => s.ingredients?.some((si) => si.ingredientId === ingredient.id))
									.sort((a, b) => {
										const aOrd = a.ingredients?.find(
											(si) => si.ingredientId === ingredient.id
										)?.sortOrder
										const bOrd = b.ingredients?.find(
											(si) => si.ingredientId === ingredient.id
										)?.sortOrder
										if (aOrd == null && bOrd == null) return 0
										if (aOrd == null) return 1
										if (bOrd == null) return -1
										return aOrd - bOrd
									})}
								onUpdate={handleUpdate}
								onDelete={
									isAdmin ||
									(ingredient.status !== 'GLOBAL' && ingredient.createdByUserId === currentUser?.id)
										? handleDelete
										: undefined
								}
								onEdit={setEditingIngredient}
								onConversionChange={loadIngredients}
								onThresholdChange={loadThresholds}
								onAddToShopping={handleAddToShopping}
								onAddToWeekPlan={handleOpenAddToWeekPlan}
								onToggleDislike={handleToggleDislike}
								isDisliked={dislikedIngredientIds.has(ingredient.id)}
								shoppingMode={shoppingMode}
								shoppingQty={shoppingQuantities[ingredient.id] ?? 0}
								onShoppingAdd={handleShoppingAdd}
								onShoppingIncrement={handleShoppingIncrement}
								onShoppingRemove={handleShoppingRemove}
							/>
						))}
					</div>
					<Pagination
						currentPage={currentPage}
						total={total}
						pageSize={pageSize}
						onPageChange={(p) =>
							setSearchParams(
								(prev) => {
									const n = new URLSearchParams(prev)
									n.set('page', String(p))
									return n
								},
								{ replace: true }
							)
						}
					/>
				</>
			)}

			{weekPlanIngredient && (
				<div className='modal-overlay' onClick={() => setWeekPlanIngredient(null)}>
					<div className='modal-card' onClick={(e) => e.stopPropagation()}>
						<h3>{t('ingredients.addToWeekPlanTitle', { name: weekPlanIngredient.name })}</h3>

						<div className='form-group'>
							<label>{t('weekPlan.dateLabel')}</label>
							<input
								type='date'
								value={weekPlanDate}
								onChange={(e) => setWeekPlanDate(e.target.value)}
							/>
						</div>

						<div className='form-row'>
							<div className='form-group'>
								<label>{t('ingredients.quantityPlaceholder')}</label>
								<input
									type='number'
									min='0'
									step='any'
									value={weekPlanQty}
									onChange={(e) => setWeekPlanQty(parseFloat(e.target.value) || 0)}
								/>
							</div>
							<div className='form-group'>
								<label>{t('ingredients.unitHeader')}</label>
								<select value={weekPlanUnit} onChange={(e) => setWeekPlanUnit(e.target.value)}>
									<option value={weekPlanIngredient.unit}>{weekPlanIngredient.unit}</option>
									{weekPlanIngredient.unit === 'g' && <option value='kg'>kg</option>}
									{weekPlanIngredient.unit === 'ml' && <option value='l'>l</option>}
									{(weekPlanIngredient.conversions || []).map((c) => (
										<option key={c.id} value={c.unitName}>
											{c.unitName}
										</option>
									))}
								</select>
							</div>
						</div>

						<div className='modal-actions'>
							<button className='btn btn-outline' onClick={() => setWeekPlanIngredient(null)}>
								{t('cancel')}
							</button>
							<button
								className='btn btn-primary'
								disabled={weekPlanQty <= 0 || addingToWeekPlan}
								onClick={handleAddToWeekPlan}>
								{addingToWeekPlan ? t('weekPlan.adding') : t('weekPlan.addBtn')}
							</button>
						</div>
					</div>
				</div>
			)}
			{proposingMany && (
				<ProposeManyModal
					onClose={() => setProposingMany(false)}
					onDone={() => {
						setProposingMany(false)
						window.location.reload()
					}}
				/>
			)}
		</div>
	)
}
