import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 'server-only' falla fuera de Next a propósito; en las pruebas se reemplaza por un módulo vacío.
  resolve: { alias: { 'server-only': new URL('./src/lib/__tests__/empty.ts', import.meta.url).pathname } },
  test: { include: ['src/**/*.test.ts'] },
});
