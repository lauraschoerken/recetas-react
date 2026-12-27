describe('Authentication', () => {
	describe('Login', () => {
		beforeEach(() => {
			cy.visit('/login')
		})

		it('should display login form', () => {
			cy.get('#login-identifier').should('be.visible')
			cy.get('input[type="password"]').should('be.visible')
			cy.get('button[type="submit"]').should('contain', 'Entrar')
		})

		it('should show error with invalid credentials', () => {
			cy.get('#login-identifier').type('wrong@test.com')
			cy.get('input[type="password"]').type('wrongpassword')
			cy.get('button[type="submit"]').click()

			cy.get('.auth-error').should('be.visible')
		})

		it('no ofrece registrarse', () => {
			cy.contains('Pídesela a quien administra').should('be.visible')
			cy.visit('/register')
			cy.url().should('include', '/login')
		})
	})

	describe('Protected Routes', () => {
		it('should redirect to login when not authenticated', () => {
			cy.visit('/recipes')
			cy.url().should('include', '/login')
		})

		it('should access protected route when authenticated', () => {
			cy.registerAndLogin()
			cy.visit('/recipes')
			cy.url().should('include', '/recipes')
		})
	})
})
