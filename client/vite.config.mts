import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import path from "node:path";
import autoprefixer from "autoprefixer";

export default defineConfig({
  plugins: [vue({ template: { compilerOptions: { compatConfig: { MODE: 2 } } } })],
  server: {
    host: "0.0.0.0",
    port: 8080,
  },
  envPrefix: "SHARED_",
  resolve: {
    alias: {
      vue: "@vue/compat",
      "@port-of-mars/shared": path.resolve("../shared/src"),
      "@port-of-mars/client": path.resolve("./src"),
      "~": path.resolve("./node_modules"),
    },
  },
  css: {
    postcss: {
      plugins: [autoprefixer({})],
    },
    preprocessorOptions: {
      scss: {
        loadPaths: [path.resolve("."), path.resolve("node_modules")],
        additionalData: `@import "src/stylesheets/utilities/_mixins.scss";
                         @import "src/stylesheets/utilities/_variables.scss";
                         @import "src/stylesheets/utilities/color-palette.scss";`,
      },
    },
  },
  define: {
    "process.env.SHARED_RELEASE_VERSION": JSON.stringify(process.env.SHARED_RELEASE_VERSION ?? ""),
    "process.env.SHARED_SENTRY_DSN": JSON.stringify(process.env.SHARED_SENTRY_DSN ?? ""),
    "process.env.SHARED_GA_TAG": JSON.stringify(process.env.SHARED_GA_TAG ?? ""),
  },
});
