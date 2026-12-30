import { FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
	adminService,
	ExternalFoodCandidate,
	ExternalFoodSource,
} from '@/services/admin'
import { useDialog } from '@/utils/dialog/DialogContext'

import { SupermarketPriceResults, useSupermarketPrices } from './SupermarketPricesPanel'

export function ExternalIngredientImportPanel() {
	const { t } = useTranslation()
	const { toast } = useDialog()
	const [source, setSource] = useState<ExternalFoodSource>('OPEN_FOOD_FACTS')
	const [query, setQuery] = useState('')
	const [selectedProduct, setSelectedProduct] = useState(0)
	const [searchedProduct, setSearchedProduct] = useState('')
	const [nutritionError, setNutritionError] = useState(false)
	const [results, setResults] = useState<ExternalFoodCandidate[]>([])
	const [loading, setLoading] = useState(false)
	const [importing, setImporting] = useState<string | null>(null)
	const prices = useSupermarketPrices()
	const products = [...new Set(query.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))]
	const product = products[selectedProduct] ?? ''

	const search = async (event: FormEvent) => {
		event.preventDefault()
		if (loading || prices.loading || product.length < 2 || product.length > 120) return
		setLoading(true)
		setSearchedProduct(product)
		setResults([])
		setNutritionError(false)
		void prices.search(product)
		try {
			setResults(await adminService.searchExternalIngredients(source, product))
		} catch {
			setNutritionError(true)
		} finally {
			setLoading(false)
		}
	}

	const importCandidate = async (candidate: ExternalFoodCandidate) => {
		setImporting(`${candidate.source}:${candidate.externalId}`)
		try {
			await adminService.importExternalIngredient(candidate)
			toast.success(t('admin.external.imported', { name: candidate.name }))
		} catch (error) {
			toast.error(error instanceof Error ? error.message : t('admin.external.importError'))
		} finally {
			setImporting(null)
		}
	}

	const updateCandidate = <K extends keyof ExternalFoodCandidate>(
		index: number,
		field: K,
		value: ExternalFoodCandidate[K]
	) => {
		setResults((current) =>
			current.map((candidate, candidateIndex) =>
				candidateIndex === index ? { ...candidate, [field]: value } : candidate
			)
		)
	}

	return (
		<section className='admin-container__section admin-external' role='tabpanel'
			id='admin-panel-externalIngredients' aria-labelledby='admin-tab-externalIngredients'>
			<div className='admin-container__section-header'>
				<div>
					<h2>{t('admin.external.title')}</h2>
					<p className='admin-container__desc'>{t('admin.external.description')}</p>
				</div>
			</div>

			<form className='admin-external__search' onSubmit={search}>
				<textarea
					aria-label={t('admin.external.productList')}
					rows={2}
					maxLength={1500}
					value={query}
					onChange={(event) => {
						setQuery(event.target.value)
						setSelectedProduct(0)
					}}
					placeholder={t('admin.external.productList')}
				/>
				{products.length > 1 && (
					<select aria-label={t('admin.external.productToSearch')} value={selectedProduct}
						onChange={(event) => setSelectedProduct(Number(event.target.value))}>
						{products.map((name, index) => <option key={name} value={index}>{name}</option>)}
					</select>
				)}
				<select aria-label={t('admin.external.nutritionSource')} value={source}
					onChange={(event) => setSource(event.target.value as ExternalFoodSource)}>
					<option value='USDA'>USDA FoodData Central</option>
					<option value='OPEN_FOOD_FACTS'>Open Food Facts</option>
				</select>
				<button className='btn btn--primary'
					disabled={loading || prices.loading || product.length < 2 || product.length > 120}>
					{loading || prices.loading ? t('loading') : t('admin.external.searchBoth')}
				</button>
			</form>

			<p className='admin-external__notice'>{t('admin.external.adminOnlyNotice')}</p>

			<div className='admin-external__results'>
				{searchedProduct && <h3>{t('admin.external.nutritionResults', { query: searchedProduct })}</h3>}
				{nutritionError && <p role='alert'>{t('admin.external.searchError')}</p>}
				{searchedProduct && !loading && !nutritionError && results.length === 0 && (
					<p>{t('admin.external.nutritionEmpty')}</p>
				)}
				{results.map((candidate, index) => {
					const key = `${candidate.source}:${candidate.externalId}`
					return (
						<article className='admin-external__result' key={key}>
							{candidate.imageUrl ? <img src={candidate.imageUrl} alt='' /> : <div className='admin-external__placeholder' />}
							<div className='admin-external__fields'>
								<input
									className='admin-external__name'
									value={candidate.name}
									onChange={(event) => updateCandidate(index, 'name', event.target.value)}
									aria-label={t('admin.external.name')}
								/>
								{candidate.brand && <p>{candidate.brand}</p>}
								<small>{candidate.source} · {candidate.externalId}</small>
								<small>{t('admin.external.nutritionBasis', { unit: candidate.unit })}</small>
								<input
									value={candidate.imageUrl ?? ''}
									onChange={(event) => updateCandidate(index, 'imageUrl', event.target.value || null)}
									placeholder={t('admin.external.imageUrl')}
								/>
								<div className='admin-external__macros'>
									{(['calories', 'protein', 'carbs', 'fat', 'fiber'] as const).map((field) => (
										<label key={field}>
											{t(`admin.external.${field}`)}
											<input
												type='number'
												step='0.01'
												min='0'
												value={candidate[field] ?? ''}
												onChange={(event) =>
													updateCandidate(
														index,
														field,
														event.target.value === '' ? null : Number(event.target.value)
													)
												}
											/>
										</label>
									))}
								</div>
							</div>
							<button
								className='btn btn--secondary'
								disabled={importing === key || !candidate.name.trim()}
								onClick={() => void importCandidate(candidate)}>
								{importing === key ? t('loading') : t('admin.external.import')}
							</button>
						</article>
					)
				})}
			</div>
			<SupermarketPriceResults result={prices.result?.query === searchedProduct ? prices.result : null}
				error={prices.error} loading={prices.loading} />
		</section>
	)
}
