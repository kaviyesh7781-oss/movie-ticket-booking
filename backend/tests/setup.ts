// Ensures the test environment wins over backend/.env before any application
// module is imported. dotenv does not override existing variables, so the test
// database URL set by vitest.config.ts is preserved.
process.env.NODE_ENV = 'test';
