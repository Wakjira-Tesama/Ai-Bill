module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@telebirr/utils$': '<rootDir>/../../../packages/utils/src/index.ts',
    '^@telebirr/types$': '<rootDir>/../../../packages/types/src/index.ts',
  },
};
