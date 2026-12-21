import type { CompatVue } from "vue";

declare module "vue" {
  const Vue: CompatVue;
  export default Vue;
}
