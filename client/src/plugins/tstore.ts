import { State } from "@port-of-mars/shared/game/client/state";
import Getters from "@port-of-mars/client/store/getters";
import Mutations from "@port-of-mars/client/store/mutations";
import type { App } from "vue";
import { Store } from "vuex";

export interface TStore {
  state: State;
  readonly getters: { [K in keyof typeof Getters]: ReturnType<(typeof Getters)[K]> };

  commit<K extends keyof typeof Mutations>(
    name: K,
    payload?: Parameters<(typeof Mutations)[K]>[1]
  ): void;
}

declare module "vue" {
  interface ComponentCustomProperties {
    $store: Store<State>;
    $tstore: TStore;
  }
}

export const TypedStore = {
  install(app: App, store: TStore) {
    app.config.globalProperties.$tstore = store;
  },
};
