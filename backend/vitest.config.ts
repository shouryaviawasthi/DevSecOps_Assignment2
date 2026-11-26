import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vitest/config';

const rootEnv = path.resolve(__dirname, '../.env');
const localEnv = path.resolve(__dirname, '.env');
if (fs.existsSync(localEnv)) dotenv.config({ path: localEnv });
if (fs.existsSync(rootEnv)) dotenv.config({ path: rootEnv });

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    env: {
      NODE_ENV: 'test',
      MOCK_LLM: 'true',
    },
  },
});
