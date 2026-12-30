import { type FormEvent, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { adminService, type SupermarketPriceResult } from '@/services/admin'

export function useSupermarketPrices() {
	const [result, setResult] = useState<SupermarketPriceResult | null>(null)
	const [error, setError] = useState('')
	const [loading, setLoading] = useState(false)

	const search = async (query: string) => {
		if (loading || query.length < 2 || query.length > 120) return
		setLoading(true)
		setError('')
		try {
			setResult(await adminService.searchSupermarketPrices(query))
		} catch (cause) {
			setError(cause instanceof Error && cause.message === 'SUPERMARKET_PRICE_RATE_LIMIT'
				? 'admin.prices.rateLimit'
				: 'admin.prices.searchError')
		} finally {
			setLoading(false)
		}
	}

	return { result, error, loading, search }
}

export function SupermarketPricesPanel({ ingredientName }: { ingredientName?: string }) {
	const { t } = useTranslation()
	const queryId = useId()
	const [query, setQuery] = useState(ingredientName ?? '')
	const prices = useSupermarketPrices()
	const cleanedQuery = query.trim()

	const search = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		void prices.search(cleanedQuery)
	}

	return (
		<section className={ingredientName === undefined ? 'admin-container__section' : undefined}
			role={ingredientName === undefined ? 'tabpanel' : undefined}
			id={ingredientName === undefined ? 'admin-panel-supermarketPrices' : undefined}
			aria-labelledby={ingredientName === undefined ? 'admin-tab-supermarketPrices' : undefined}>
			{ingredientName === undefined && <h2>{t('admin.tabs.supermarketPrices')}</h2>}
			<p className='admin-container__desc'>{t('admin.prices.description')}</p>
			<form className='admin-prices__search' onSubmit={search}>
				<label htmlFor={queryId}>{t('admin.prices.query')}</label>
				<div>
					<input id={queryId} className='form-input' type='search'
						value={query} maxLength={120} minLength={2} required
						onChange={(event) => setQuery(event.target.value)}
						placeholder={t('admin.prices.placeholder')} />
					<button className='btn btn-primary' disabled={prices.loading || cleanedQuery.length < 2 || cleanedQuery.length > 120}>
						{prices.loading ? t('loading') : prices.result?.query === cleanedQuery
							? t('admin.prices.refresh') : t('search')}
					</button>
				</div>
			</form>
			<SupermarketPriceResults {...prices} />
		</section>
	)
}

export function SupermarketPriceResults({ result, error, loading }: Pick<
	ReturnType<typeof useSupermarketPrices>, 'result' | 'error' | 'loading'
>) {
	const { t, i18n } = useTranslation()
	const price = new Intl.NumberFormat(i18n.resolvedLanguage || 'es', {
		style: 'currency',
		currency: 'EUR',
	})
	return (
		<>
			{error && <p role='alert'>{t(error)}</p>}
			<div aria-live='polite' aria-busy={loading}>
				{result && (
					<>
						<h3>{t('admin.prices.results', { query: result.query })}</h3>
						{result.offers.length === 0 ? <p>{t('admin.prices.empty')}</p> : (
							<ul className='admin-prices__offers'>
								{result.offers.map((offer, index) => (
									<li key={`${offer.retailer}-${index}`}>
										<div>
											<strong>{offer.retailer}</strong>
											<span>{offer.name}</span>
											<small className={`admin-prices__match admin-prices__match--${offer.match}`}>
												{t(`admin.prices.${offer.match}`)}
											</small>
										</div>
										<div>
											<strong>{price.format(offer.price)}</strong>
											{offer.unitPrice !== null && offer.unit && (
												<small>{price.format(offer.unitPrice)}/{offer.unit}</small>
											)}
											{offer.sourceUrl && (
												<a href={offer.sourceUrl} target='_blank' rel='noreferrer'>
													{t('admin.prices.viewStore', { retailer: offer.retailer })}
												</a>
											)}
										</div>
									</li>
								))}
							</ul>
						)}
					</>
				)}
			</div>
			<p className='admin-external__notice'>
				{t('admin.prices.notice')}{' '}
				<a href='https://superfudis.com/' target='_blank' rel='noreferrer'>Superfudis</a>
			</p>
		</>
	)
}
