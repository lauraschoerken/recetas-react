import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { RecipeImportIngredientPreview, RecipeImportPreviewItem } from '@/services/recipe'

type ImportConflict = { key: string; ingredientName: string }
type ImportResolution = { ingredientId?: number | null; name?: string; createNew?: boolean }

interface RecipeImportPreviewProps {
	recipes: RecipeImportPreviewItem[]
	conflicts: ImportConflict[]
	resolutions: Record<string, ImportResolution>
	onChange: (recipes: RecipeImportPreviewItem[]) => void
}

const ingredientLabel = (item: RecipeImportIngredientPreview) =>
	item.ingredientName || item.ingredient?.name || item.name || ''

const quantityLabel = (item: RecipeImportIngredientPreview) =>
	[item.quantity, item.unit]
		.filter((value) => value !== null && value !== undefined && value !== '')
		.join(' ')

const updateIngredientName = (
	item: RecipeImportIngredientPreview,
	name: string
): RecipeImportIngredientPreview => ({
	...item,
	...(item.ingredientName !== undefined ? { ingredientName: name } : {}),
	...(item.name !== undefined || item.ingredientName === undefined ? { name } : {}),
	...(item.ingredient ? { ingredient: { ...item.ingredient, name } } : {}),
})

function RecipePreviewCard({
	recipe,
	nested = false,
	path,
	editing,
	onChange,
}: {
	recipe: RecipeImportPreviewItem
	nested?: boolean
	path: string
	editing: boolean
	onChange: (recipe: RecipeImportPreviewItem) => void
}) {
	const { t } = useTranslation()
	const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : []
	const components = Array.isArray(recipe.components) ? recipe.components : []
	const imageUrl = recipe.imageUrl || recipe.image || ''
	const setField = <K extends keyof RecipeImportPreviewItem>(
		field: K,
		value: RecipeImportPreviewItem[K]
	) => onChange({ ...recipe, [field]: value })

	return (
		<article className={`import-preview-recipe${nested ? ' is-nested' : ''}`}>
			<div className='import-preview-summary'>
				{imageUrl && <img src={imageUrl} alt={recipe.title || t('recipes.importPreviewImage')} />}
				<div>
					{nested && (
						<span className='import-preview-nested-label'>{t('recipes.importPreviewNested')}</span>
					)}
					{editing ? (
						<div className='import-preview-edit-grid'>
							<label className='is-wide'>
								<span>{t('recipes.importPreviewFieldTitle')}</span>
								<input
									value={recipe.title || ''}
									onChange={(e) => setField('title', e.target.value)}
								/>
							</label>
							<label>
								<span>{t('recipes.importPreviewFieldServings')}</span>
								<input
									type='number'
									min='1'
									value={recipe.servings ?? ''}
									onChange={(e) => setField('servings', Number(e.target.value) || undefined)}
								/>
							</label>
							<label>
								<span>{t('recipes.importPreviewFieldMinutes')}</span>
								<input
									type='number'
									min='0'
									value={recipe.cookTimeMinutes ?? recipe.cookTime ?? ''}
									onChange={(e) => setField('cookTimeMinutes', Number(e.target.value) || undefined)}
								/>
							</label>
							<label>
								<span>{t('recipes.importPreviewFieldDifficulty')}</span>
								<select
									value={recipe.difficulty || ''}
									onChange={(e) => setField('difficulty', e.target.value)}>
									<option value='easy'>easy</option>
									<option value='medium'>medium</option>
									<option value='hard'>hard</option>
								</select>
							</label>
							<label className='is-wide'>
								<span>{t('recipes.importPreviewFieldImage')}</span>
								<input
									type='url'
									value={imageUrl}
									onChange={(e) => setField('imageUrl', e.target.value)}
								/>
							</label>
							<label className='is-wide'>
								<span>{t('recipes.importPreviewFieldDescription')}</span>
								<textarea
									rows={3}
									value={recipe.description || ''}
									onChange={(e) => setField('description', e.target.value)}
								/>
							</label>
							<label className='is-wide'>
								<span>{t('recipes.importPreviewFieldInstructions')}</span>
								<textarea
									rows={6}
									value={recipe.instructions || ''}
									onChange={(e) => setField('instructions', e.target.value)}
								/>
							</label>
						</div>
					) : (
						<>
							<h4>{recipe.title || t('recipes.importPreviewUntitled')}</h4>
							<div className='import-preview-metadata'>
								{recipe.servings != null && (
									<span>{t('recipes.importPreviewServings', { count: recipe.servings })}</span>
								)}
								{(recipe.cookTimeMinutes ?? recipe.cookTime) != null && (
									<span>
										{t('recipes.importPreviewMinutes', {
											count: recipe.cookTimeMinutes ?? recipe.cookTime,
										})}
									</span>
								)}
								{recipe.difficulty && <span>{recipe.difficulty}</span>}
							</div>
							{recipe.description && <p>{recipe.description}</p>}
						</>
					)}
				</div>
			</div>
			{!editing && recipe.instructions && (
				<details className='import-preview-instructions'>
					<summary>{t('recipes.importPreviewInstructions')}</summary>
					<p>{recipe.instructions}</p>
				</details>
			)}

			{ingredients.length > 0 && (
				<section className='import-preview-section'>
					<h5>{t('recipes.importPreviewIngredients', { count: ingredients.length })}</h5>
					<ul className={editing ? 'is-editing' : ''}>
						{ingredients.map((item, index) => (
							<li key={index}>
								{editing ? (
									<>
										<input
											aria-label={t('recipes.importPreviewFieldIngredientName')}
											value={ingredientLabel(item)}
											onChange={(e) => {
												const next = [...ingredients]
												next[index] = updateIngredientName(item, e.target.value)
												setField('ingredients', next)
											}}
										/>
										<input
											type='number'
											aria-label={t('recipes.importPreviewFieldQuantity')}
											value={item.quantity ?? ''}
											onChange={(e) => {
												const next = [...ingredients]
												next[index] = { ...item, quantity: Number(e.target.value) || 0 }
												setField('ingredients', next)
											}}
										/>
										<input
											aria-label={t('recipes.importPreviewFieldUnit')}
											value={item.unit || ''}
											onChange={(e) => {
												const next = [...ingredients]
												next[index] = { ...item, unit: e.target.value }
												setField('ingredients', next)
											}}
										/>
									</>
								) : (
									<>
										<span>{ingredientLabel(item)}</span>
										{quantityLabel(item) && <strong>{quantityLabel(item)}</strong>}
									</>
								)}
							</li>
						))}
					</ul>
				</section>
			)}

			{components.length > 0 && (
				<section className='import-preview-section import-preview-components'>
					<h5>{t('recipes.importPreviewComponents', { count: components.length })}</h5>
					{components.map((component, componentIndex) => (
						<div className='import-preview-component' key={componentIndex}>
							{editing ? (
								<input
									aria-label={t('recipes.importPreviewFieldComponentName')}
									value={component.name || ''}
									onChange={(e) => {
										const next = [...components]
										next[componentIndex] = { ...component, name: e.target.value }
										setField('components', next)
									}}
								/>
							) : (
								<strong>{component.name || t('recipes.importPreviewComponent')}</strong>
							)}
							{Array.isArray(component.options) && (
								<ul className={editing ? 'is-editing' : ''}>
									{component.options.map((option, optionIndex) => (
										<li key={optionIndex}>
											{editing && (
												<input
													type='radio'
													name={`default-${path}-${componentIndex}`}
													aria-label={t('recipes.importPreviewSetDefault', { name: option.name })}
													checked={Boolean(option.isDefault)}
													onChange={() => {
														const next = [...components]
														next[componentIndex] = {
															...component,
															options: component.options?.map((entry, currentIndex) => ({
																...entry,
																isDefault: currentIndex === optionIndex,
															})),
														}
														setField('components', next)
													}}
												/>
											)}
											{editing ? (
												<input
													aria-label={t('recipes.importPreviewFieldOptionName')}
													value={option.name || ''}
													onChange={(e) => {
														const next = [...components]
														const options = [...(component.options || [])]
														options[optionIndex] = { ...option, name: e.target.value }
														next[componentIndex] = { ...component, options }
														setField('components', next)
													}}
												/>
											) : (
												<>
													<span>{option.name || ingredientLabel(option)}</span>
													{option.isDefault && <small>{t('recipes.importPreviewDefault')}</small>}
												</>
											)}
										</li>
									))}
								</ul>
							)}
							{(component.options || []).map((option, optionIndex) =>
								option.recipe ? (
									<RecipePreviewCard
										key={`nested-${optionIndex}`}
										recipe={option.recipe}
										nested
										path={`${path}-${componentIndex}-${optionIndex}`}
										editing={editing}
										onChange={(nestedRecipe) => {
											const next = [...components]
											const options = [...(component.options || [])]
											options[optionIndex] = { ...option, recipe: nestedRecipe }
											next[componentIndex] = { ...component, options }
											setField('components', next)
										}}
									/>
								) : null
							)}
						</div>
					))}
				</section>
			)}
		</article>
	)
}

export function RecipeImportPreview({
	recipes,
	conflicts,
	resolutions,
	onChange,
}: RecipeImportPreviewProps) {
	const { t } = useTranslation()
	const [editing, setEditing] = useState(false)
	return (
		<div className='import-preview-content'>
			<div className='import-preview-toolbar'>
				<div>{t('recipes.importPreviewRecipeCount', { count: recipes.length })}</div>
				<button
					type='button'
					className='btn btn-outline btn-sm'
					onClick={() => setEditing(!editing)}>
					{t(editing ? 'recipes.importPreviewFinishEditing' : 'recipes.importPreviewEdit')}
				</button>
			</div>
			{recipes.map((recipe, index) => (
				<RecipePreviewCard
					key={index}
					recipe={recipe}
					path={`recipe-${index}`}
					editing={editing}
					onChange={(updated) => {
						const next = [...recipes]
						next[index] = updated
						onChange(next)
					}}
				/>
			))}
			{conflicts.length > 0 && (
				<section className='import-preview-resolutions'>
					<h4>{t('recipes.importPreviewResolutions')}</h4>
					<ul>
						{conflicts.map((conflict) => {
							const resolution = resolutions[conflict.key]
							return (
								<li key={conflict.key}>
									<span>{conflict.ingredientName}</span>
									<strong>
										{resolution?.createNew
											? t('recipes.importPreviewWillCreate')
											: t('recipes.importPreviewWillReuse', { name: resolution?.name })}
									</strong>
								</li>
							)
						})}
					</ul>
				</section>
			)}
		</div>
	)
}
