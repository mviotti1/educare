describe('smoke', () => {
  it('renderiza y muestra el estado que devuelve la API', () => {
    // La API se mockea: este job no necesita backend ni SQL Server,
    // así que corre en ~1-2 min y no se rompe por algo ajeno al front.
    cy.intercept('GET', '/api/health', {
      statusCode: 200,
      body: { status: 'ok', uptime: 1.23 },
    }).as('health')

    cy.visit('/')
    cy.contains('h1', 'Educare').should('be.visible')

    cy.wait('@health')
    cy.get('[data-cy="api-status"]').should('have.text', 'ok')
  })

  it('degrada con elegancia si la API falla', () => {
    cy.intercept('GET', '/api/health', { statusCode: 503, body: {} }).as('health')

    cy.visit('/')
    cy.wait('@health')
    cy.get('[data-cy="api-status"]').should('have.text', 'sin conexión')
  })
})
