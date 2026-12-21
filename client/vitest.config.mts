import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { mergeConfig } from "vite";
import viteConfig from "./vite.config.mts";

const esModule = (path: string) =>
  fileURLToPath(new URL(`./node_modules/${path}`, import.meta.url));

export default mergeConfig(
  viteConfig,
  defineConfig({
    resolve: {
      // The CommonJS entry points can load a second Vue runtime in Vitest.
      alias: {
        vue: esModule("@vue/compat/dist/vue.esm-bundler.js"),
        "@vue/test-utils": esModule("@vue/test-utils/dist/vue-test-utils.esm-bundler.mjs"),
        "vue-property-decorator": esModule("vue-property-decorator/lib/index.js"),
        "vue-class-component": esModule("vue-class-component/dist/vue-class-component.esm.js"),
      },
    },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./tests/vitest.setup.ts"],
      server: { deps: { inline: true } },
    },
  })
);
