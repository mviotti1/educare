export default {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  coverageProvider: 'v8',
  collectCoverageFrom: ['src/**/*.js'],
  coverageReporters: ['text-summary', 'lcov'],
  // SQL Server puede tardar en el primer handshake TLS.
  testTimeout: 30000,
};
