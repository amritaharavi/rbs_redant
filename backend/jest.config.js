
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__test__/**/*.test.ts'],
  // collectCoverage: true,
  collectCoverageFrom: [
  'src/**/*.ts',
  '!**/*.d.ts',
  '!**/__test__/**',
],
  coverageDirectory: 'coverage',
  coverageReporters: ['html', 'text'],
};
