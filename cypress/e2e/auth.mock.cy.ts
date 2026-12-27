/**
 * Tests de autenticación con mocks (sin backend real).
 *
 * Cubre:
 * - Renderizado del formulario de login
 * - Login exitoso (mock de POST /api/auth/login)
 * - Login con credenciales incorrectas (mock de error 401)
 * - Redireccion desde ruta protegida sin sesión
 * - Redirección si ya hay sesión (PublicOnlyRoutes)
 * - Renderizado del formulario de registro
 * - Validación local de contraseñas distintas
 * - Logout
 */
describe('Auth — con mocks', () => {
	// Respuesta estándar de login
	const mockAuthResponse = {
		user: { id: 1, email: 'test@test.com', name: 'Test User', role: 'USER' },
		token:
			'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJVU0VSIiwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjk5OTk5OTk5OTl9.mock-signature',
	}

	beforeEach(() => {
		// Interceptar invitaciones pendientes (necesario para el layout principal)
		cy.stubHouseholdInterceptors()
		cy.intercept('GET', '/api/alerts*', { body: [] }).as('getAlerts')
	})

	// ── Formulario de login ────────────────────────────────────────────────────

	describe('Formulario de Login', () => {
		beforeEach(() => {
			cy.visit('/login')
		})

		it('muestra el formulario de login correctamente', () => {
			cy.get('#login-identifier').should('be.visible')
			cy.get('input[type="password"]').should('be.visible')
			cy.get('button[type="submit"]').should('be.visible')
		})

		it('tiene el campo de email vacío al cargar', () => {
			cy.get('#login-identifier').should('have.value', '')
		})

		it('no ofrece registrarse', () => {
			cy.contains('Pídesela a quien administra').should('be.visible')
			cy.visit('/register')
			cy.url().should('include', '/login')
		})
	})

	// ── Login exitoso ──────────────────────────────────────────────────────────

	describe('Login exitoso', () => {
		beforeEach(() => {
			cy.intercept('POST', '/api/auth/login', { body: mockAuthResponse, statusCode: 200 }).as(
				'loginRequest'
			)
			cy.intercept('GET', '/api/recipes*', { body: { data: [], total: 0 } }).as('getRecipes')
			cy.intercept('GET', '/api/recipes/authors', { body: [] }).as('getAuthors')
			cy.intercept('GET', '/api/ingredient-tags*', { body: [] }).as('getTags')
			cy.visit('/login')
		})

		it('redirige a /recipes tras un login correcto', () => {
			cy.get('#login-identifier').type('test@test.com')
			cy.get('input[type="password"]').type('password123')
			cy.get('button[type="submit"]').click()

			cy.wait('@loginRequest')
			cy.url().should('include', '/recipes')
		})

		it('guarda el token en localStorage tras el login', () => {
			cy.get('#login-identifier').type('test@test.com')
			cy.get('input[type="password"]').type('password123')
			cy.get('button[type="submit"]').click()

			cy.wait('@loginRequest')
			cy.window().then((win) => {
				expect(win.localStorage.getItem('token')).to.equal(mockAuthResponse.token)
			})
		})
	})

	// ── Login con error ────────────────────────────────────────────────────────

	describe('Login con credenciales incorrectas', () => {
		beforeEach(() => {
			cy.intercept('POST', '/api/auth/login', {
				statusCode: 401,
				body: { error: 'Credenciales inválidas' },
			}).as('loginError')
			cy.visit('/login')
		})

		it('muestra mensaje de error cuando las credenciales son incorrectas', () => {
			cy.get('#login-identifier').type('wrong@test.com')
			cy.get('input[type="password"]').type('wrongpassword')
			cy.get('button[type="submit"]').click()

			cy.wait('@loginError')
			cy.get('.auth-error').should('be.visible')
		})

		it('no redirige a /recipes cuando falla el login', () => {
			cy.get('#login-identifier').type('wrong@test.com')
			cy.get('input[type="password"]').type('wrongpassword')
			cy.get('button[type="submit"]').click()

			cy.wait('@loginError')
			cy.url().should('include', '/login')
		})
	})

	// ── Guard: rutas protegidas ────────────────────────────────────────────────

	describe('Guard de rutas protegidas', () => {
		it('redirige a /login si no hay sesión', () => {
			cy.visit('/recipes')
			cy.url().should('include', '/login')
		})

		it('redirige a /login al intentar acceder a /ingredients sin sesión', () => {
			cy.visit('/ingredients')
			cy.url().should('include', '/login')
		})

		it('accede a /recipes si hay sesión válida en localStorage', () => {
			cy.intercept('GET', '/api/recipes*', { body: { data: [], total: 0 } }).as('getRecipes')
			cy.intercept('GET', '/api/recipes/authors', { body: [] }).as('getAuthors')
			cy.intercept('GET', '/api/ingredient-tags*', { body: [] }).as('getTags')

			cy.stubSession()
			cy.visit('/recipes')
			cy.url().should('include', '/recipes')
		})
	})

	// ── Guard: rutas públicas ──────────────────────────────────────────────────

	describe('Guard de rutas públicas (PublicOnlyRoutes)', () => {
		it('redirige a /recipes si ya hay sesión y se visita /login', () => {
			cy.intercept('GET', '/api/recipes*', { body: { data: [], total: 0 } }).as('getRecipes')
			cy.intercept('GET', '/api/recipes/authors', { body: [] }).as('getAuthors')
			cy.intercept('GET', '/api/ingredient-tags*', { body: [] }).as('getTags')

			cy.stubSession()
			cy.visit('/login')
			cy.url().should('include', '/recipes')
		})

	})

	// ── Logout ─────────────────────────────────────────────────────────────────

	describe('Logout', () => {
		beforeEach(() => {
			cy.intercept('GET', '/api/recipes*', { body: { data: [], total: 0 } }).as('getRecipes')
			cy.intercept('GET', '/api/recipes/authors', { body: [] }).as('getAuthors')
			cy.intercept('GET', '/api/ingredient-tags*', { body: [] }).as('getTags')

			cy.stubSession()
			cy.visit('/recipes')
		})

		it('limpia localStorage al hacer logout', () => {
			// Busca el elemento de logout (icono/botón en el header)
			cy.get('[data-testid="user-menu"], .user-menu, .nav-user').first().click()
			cy.contains(/cerrar sesión|logout/i).click()

			cy.window().then((win) => {
				expect(win.localStorage.getItem('token')).to.be.null
				expect(win.localStorage.getItem('user')).to.be.null
			})
		})

		it('redirige a /login tras hacer logout', () => {
			cy.get('[data-testid="user-menu"], .user-menu, .nav-user').first().click()
			cy.contains(/cerrar sesión|logout/i).click()

			cy.url().should('include', '/login')
		})
	})
})
