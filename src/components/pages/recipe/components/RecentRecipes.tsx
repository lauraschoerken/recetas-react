import './RecentRecipes.scss'

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { Recipe, recipeService } from '@/services/recipe'
import { clearRecent, readRecent } from '@/utils/recentRecipes'
import { thumbnail } from '@/utils/thumbnail'

export function RecentRecipes({ userId }: { userId: number }) {
	const { t } = useTranslation()
	const [recipes, setRecipes] = useState<Recipe[]>([])

	useEffect(() => {
		let current = true
		const ids = readRecent(userId)
		if (ids.length === 0) return
		recipeService
			.getByIds(ids)
			.then((found) => current && setRecipes(found))
			.catch(() => undefined)
		return () => {
			current = false
		}
	}, [userId])

	if (recipes.length === 0) return null

	return (
		<section className='recent-recipes' aria-labelledby='recent-recipes-title'>
			<div className='recent-recipes__header'>
				<h2 id='recent-recipes-title'>{t('recipes.recentTitle')}</h2>
				<button
					type='button'
					className='btn btn-outline btn-sm'
					onClick={() => {
						clearRecent(userId)
						setRecipes([])
					}}>
					{t('recipes.recentClear')}
				</button>
			</div>
			<ul>
				{recipes.map((recipe) => (
					<li key={recipe.id}>
						<Link to={`/recipes/${recipe.id}`}>
							{recipe.imageUrl ? (
								<img src={thumbnail(recipe.imageUrl, 320)} alt='' loading='lazy' />
							) : (
								<span className='recent-recipes__no-image' aria-hidden='true' />
							)}
							<strong>{recipe.title}</strong>
							<small>{t(recipe.isPublic ? 'public' : 'private')}</small>
						</Link>
					</li>
				))}
			</ul>
		</section>
	)
}
