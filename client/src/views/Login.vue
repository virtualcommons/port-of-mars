<template>
  <b-container
    fluid
    class="w-100 d-flex justify-content-center align-items-start p-2 p-md-3 backdrop"
  >
    <div id="login-container" class="content-container">
      <div>
        <h1 class="text-center">Login or Sign Up</h1>
        <hr />
        <p>
          Port of Mars is now in Open Beta, where anyone aged 18 and over<AgeTooltip
            placement="top"
          />
          can participate as long as they agree to our
          <a target="_blank" href="https://researchintegrity.asu.edu/human-subjects"
            >Arizona State University IRB-approved</a
          >
          consent form and
          <b-button variant="link" class="p-0" v-b-toggle="'coc-collapse'">
            code of conduct </b-button
          >.
        </p>
        <b-collapse id="coc-collapse" class="p-2 backdrop">
          <ul>
            <li>Abstain from personal attacks or harassment</li>
            <li>
              Abstain from using profanity or offensive language when communicating with your fellow
              participants
            </li>
            <li>Only communicate with other participants via the chat options within the game</li>
          </ul>
        </b-collapse>
        <hr />
        <div v-if="isDevMode">
          <b-form-checkbox v-model="toggleDevLogin">
            <p v-if="toggleDevLogin">Test Mode Enabled</p>
            <p v-else>Enable Test Mode</p>
          </b-form-checkbox>
          <b-form inline v-if="isDevMode && toggleDevLogin" @submit="devLogin">
            <b-form-checkbox v-model="shouldSkipVerification">
              <p>Skip consent/verification</p>
            </b-form-checkbox>
            <b-form-input
              class="w-100 mb-2"
              id="input-username"
              v-model="devLoginUsername"
              aria-label="Test mode username"
              placeholder="Sign up or sign back in with a username"
              description="Enter any unique-ish username"
              required
            >
            </b-form-input>
            <b-button class="w-100 mb-3" type="submit" variant="primary" size="lg">
              <b-icon-file-earmark-code class="float-left" />Sign in (Test Mode)
            </b-button>
          </b-form>
          <b-alert v-if="error" variant="warning">{{ error }}</b-alert>
        </div>
        <b-button block variant="white" size="lg" class="mb-3" :href="googleLoginUrl">
          <b-icon-google class="float-left" />Sign in with Google
        </b-button>
        <b-button block variant="facebook" size="lg" class="mb-3" :href="facebookLoginUrl">
          <b-icon-facebook class="float-left" />Sign in with Facebook
        </b-button>
      </div>
    </div>
  </b-container>
</template>

<script lang="ts">
import { Component, Vue } from "vue-property-decorator";
import { url } from "@port-of-mars/client/util";
import { isDevOrStaging } from "@port-of-mars/shared/settings";
import { CONSENT_PAGE } from "@port-of-mars/shared/routes";
import AgeTooltip from "@port-of-mars/client/components/global/AgeTooltip.vue";

@Component({
  components: {
    AgeTooltip,
  },
})
export default class Login extends Vue {
  isDevMode: boolean = false;
  toggleDevLogin: boolean = false;
  shouldSkipVerification: boolean = true;
  devLoginUsername: string = "";
  error: string = "";

  consent = { name: CONSENT_PAGE };

  async created() {
    this.isDevMode = isDevOrStaging();
  }

  get googleLoginUrl() {
    return url("/auth/google");
  }

  get facebookLoginUrl() {
    return url("/auth/facebook");
  }

  async devLogin(e: Event) {
    e.preventDefault();
    const devLoginData: any = {
      username: this.devLoginUsername,
      password: "testing",
    };
    try {
      console.log(this.shouldSkipVerification);
      await this.$ajax.devLogin(devLoginData, this.shouldSkipVerification);
    } catch (e) {
      if (e instanceof Error) {
        this.error = e.message;
      }
    }
  }
}
</script>

<style lang="scss" scoped>
#login-container {
  padding: clamp(0.75rem, 3vw, 1.5rem);
  width: min(100%, 30rem);

  h1 {
    font-size: clamp(1.375rem, 5vw, 2rem);
  }

  hr {
    margin: 1rem 0;
  }
}

ul {
  list-style: circle !important;
  padding-left: 2rem;
}
</style>
