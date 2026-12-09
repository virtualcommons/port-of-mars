import { BootstrapVue, IconsPlugin } from "bootstrap-vue";
import * as Colyseus from "colyseus.js";
import Vue, { createApp } from "vue";
import VueGtag from "vue-gtag";
import * as Sentry from "@sentry/vue";
import { settings, isStagingOrProduction, SERVER_URL_WS } from "@port-of-mars/shared/settings";
import { Ajax } from "@port-of-mars/client/plugins/ajax";
import { TypedStore } from "@port-of-mars/client/plugins/tstore";
import { getAssetUrl, SfxManager } from "@port-of-mars/client/util";
import App from "./App.vue";
import router from "./router";
import store from "./store";

// Vue 2's recursive data merge can recurse into cyclic component state.
Vue.configureCompat({ OPTIONS_DATA_MERGE: false });
Vue.use(BootstrapVue);
Vue.use(IconsPlugin); // FIXME: import only the icons we need

const app = createApp(App);
app.use(store);
app.use(TypedStore, store);
app.use(Ajax, { router, store });
app.use(router);

if (isStagingOrProduction()) {
  Sentry.init({
    dsn: import.meta.env.SHARED_SENTRY_DSN,
    integrations: [
      Sentry.browserTracingIntegration({ router }),
      Sentry.vueIntegration({ app, tracingOptions: { trackComponents: true } }),
    ],
    tracesSampleRate: 1,
  });
  app.use(
    VueGtag,
    {
      config: {
        id: import.meta.env.SHARED_GA_TAG,
      },
    },
    router
  );
}

app.provide("$client", new Colyseus.Client(SERVER_URL_WS || undefined));
app.provide("$sfx", new SfxManager());

app.config.globalProperties.$getAssetUrl = getAssetUrl;
app.config.globalProperties.$settings = settings;
declare module "vue" {
  interface ComponentCustomProperties {
    $settings: typeof settings;
    $getAssetUrl: typeof getAssetUrl;
  }
}

app.mount("#app");
