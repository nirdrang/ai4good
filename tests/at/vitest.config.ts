import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      'npm:@anthropic-ai/sdk@0.115.0': '@anthropic-ai/sdk',
      'npm:ai@7.0.102': 'ai',
      'npm:@ai-sdk/openai@4.0.67': '@ai-sdk/openai',
      'npm:acorn@8.16.0': 'acorn',
      'npm:acorn-jsx@5.3.2': 'acorn-jsx',
      'npm:sucrase@3.35.1': 'sucrase',
    },
  },
  test: {
    include: ['suites/**/*.test.ts', 'harness/**/*.selftest.ts'],
    globalSetup: ['harness/github-fixture.ts'],
    environment: 'node',
    testTimeout: 30_000,
    hookTimeout: 30_000,
    fileParallelism: process.env.AT_TIER !== 'integration',
  },
});
