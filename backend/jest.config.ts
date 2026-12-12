import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  globalSetup: '<rootDir>/tests/globalSetup.ts',
  clearMocks: true,
  coverageDirectory: 'coverage',
  testTimeout: 20000,
};

export default config;