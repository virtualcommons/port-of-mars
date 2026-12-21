import { createStore } from "vuex";
import * as _ from "lodash";

import getters from "./getters";
import mutations from "./mutations";
import actions from "./actions";
import { initialStoreState } from "@port-of-mars/shared/game/client/state";

export interface StoreState {
  playerRole: string;
  timeRemaining: number;
}

const store = createStore({
  state: _.cloneDeep(initialStoreState),
  mutations,
  getters,
  actions,
});

export default store;
