import {defineConfig} from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.js'],
        coverage: {
            include: ['src/lib/**/*.js'],
            reporter: ['text', 'json-summary'],
            thresholds: {lines: 90, branches: 85},
        },
    },
});
