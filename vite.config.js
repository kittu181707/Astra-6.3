import { defineConfig } from 'vite'

// Keep the engine cacheable across art and gameplay releases. Only the
// packages' own modules enter these groups, never application-side assets.
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'three-core',
              test: /three[\\/]build[\\/]three\.core\.js$/,
              priority: 3,
              includeDependenciesRecursively: false,
            },
            {
              name: 'three-webgl',
              test: /three[\\/]build[\\/]three\.module\.js$/,
              priority: 2,
              includeDependenciesRecursively: false,
            },
            {
              name: 'three-addons',
              test: /three[\\/]examples[\\/]jsm[\\/]/,
              priority: 1,
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
})
