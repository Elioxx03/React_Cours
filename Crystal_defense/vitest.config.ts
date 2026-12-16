import { defineConfig } from 'vitest/config'

// Un seul `npm test` à la racine : les tests du moteur partagé, du serveur et du client.
export default defineConfig({
  test: {
    include: ['shared/src/**/*.test.ts', 'server/src/**/*.test.ts', 'client/src/**/*.test.ts'],
  },
})
