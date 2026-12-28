import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom'

import { LoginContainer } from '@/components/pages/auth/containers/LoginContainer'
import { AlertsContainer } from '@/components/pages/alerts/containers/AlertsContainer'
import { PanelConsentContainer } from '@/components/pages/auth/containers/PanelConsentContainer'
import { AcceptInviteContainer } from '@/components/pages/auth/containers/AcceptInviteContainer'
import { HomeContainer } from '@/components/pages/home/containers/HomeContainer'
import { IngredientListContainer } from '@/components/pages/ingredient/containers/IngredientListContainer'
import { SettingsContainer } from '@/components/pages/profile/containers/SettingsContainer'
import { MacrosContainer } from '@/components/pages/profile/containers/MacrosContainer'
import { RecipeDetailContainer } from '@/components/pages/recipe/containers/RecipeDetailContainer'
import { RecipeFormContainer } from '@/components/pages/recipe/containers/RecipeFormContainer'
import { RecipeListContainer } from '@/components/pages/recipe/containers/RecipeListContainer'
import { ShoppingListContainer } from '@/components/pages/shopping/containers/ShoppingListContainer'
import { WeekPlanContainer } from '@/components/pages/weekplan/containers/WeekPlanContainer'
import { AdminContainer } from '@/components/pages/admin/containers/AdminContainer'
import { ProductListContainer } from '@/components/pages/product/containers/ProductListContainer'
import { WorkoutsContainer } from '@/components/pages/workout/containers/WorkoutsContainer'
import { IndexLayout } from '@/layouts'
import { authService } from '@/services/auth'

const ProtectedRoutes = () => {
	if (!authService.isAuthenticated()) {
		return <Navigate to='/login' replace />
	}

	return <Outlet />
}

/** La petición de Household no se pierde al pasar por el inicio de sesión. */
const ConsentRoutes = () => {
	const { pathname, search } = useLocation()
	if (!authService.isAuthenticated()) {
		return <Navigate to='/login' replace state={{ from: pathname + search }} />
	}

	return <Outlet />
}

const PublicOnlyRoutes = () => {
	if (authService.isAuthenticated()) {
		return <Navigate to='/recipes' replace />
	}

	return <Outlet />
}

const AdminRoutes = () => {
	if (!authService.isAuthenticated()) {
		return <Navigate to='/login' replace />
	}
	if (!authService.isAdmin()) {
		return <Navigate to='/recipes' replace />
	}
	return <Outlet />
}

export const router = createBrowserRouter([
	{
		element: <PublicOnlyRoutes />,
		children: [
			{
				path: '/',
				element: <IndexLayout layout='minimal' />,
				children: [
					{ index: true, element: <Navigate to='/login' replace /> },
					{ path: 'login', element: <LoginContainer /> },
				],
			},
		],
	},
	{
		element: <ConsentRoutes />,
		children: [
			{
				path: '/',
				element: <IndexLayout layout='minimal' />,
				children: [
					{ path: 'integrations/household/authorize', element: <PanelConsentContainer /> },
				],
			},
		],
	},
	{
		element: <AdminRoutes />,
		children: [
			{
				path: '/',
				element: <IndexLayout />,
				children: [{ path: 'admin', element: <AdminContainer /> }],
			},
		],
	},
	{
		element: <ProtectedRoutes />,
		children: [
			{
				path: '/',
				element: <IndexLayout />,
				children: [
					{ index: true, element: <Navigate to='/recipes' replace /> },
					{ path: 'recipes', element: <RecipeListContainer /> },
					{ path: 'recipes/new', element: <RecipeFormContainer /> },
					{ path: 'recipes/:id', element: <RecipeDetailContainer /> },
					{ path: 'recipes/:id/edit', element: <RecipeFormContainer /> },
					{ path: 'home', element: <HomeContainer /> },
					{ path: 'ingredients', element: <IngredientListContainer /> },
					{ path: 'week-plan', element: <WeekPlanContainer /> },
					{ path: 'workouts', element: <WorkoutsContainer /> },
					{ path: 'shopping-list', element: <ShoppingListContainer /> },
					{ path: 'products', element: <ProductListContainer /> },
					{ path: 'settings', element: <SettingsContainer /> },
					{ path: 'macros', element: <MacrosContainer /> },
					{ path: 'alerts', element: <AlertsContainer /> },
					{ path: 'accept-invite', element: <AcceptInviteContainer /> },
				],
			},
		],
	},
	{
		path: '*',
		element: <Navigate to={authService.isAuthenticated() ? '/recipes' : '/login'} replace />,
	},
])
