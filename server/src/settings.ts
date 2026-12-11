import {
  MemoryEmailer,
  Emailer,
  MailgunEmailer,
  ResendEmailer,
} from "@port-of-mars/server/services/email/emailers";
import { LogService, DevLogging, Logging } from "@port-of-mars/server/services/logging";
import { BASE_URL, SERVER_URL_HTTP } from "@port-of-mars/shared/settings";
import * as fs from "fs";

const readSecret = (filename: string): string => {
  return fs.readFileSync(`/run/secrets/${filename}`, "utf8").trim();
};

export interface AppSettings {
  emailer: Emailer;
  host: string;
  serverHost: string;
  logging: Logging;
  secret: string;
  googleAuth: {
    clientId: string;
    clientSecret: string;
  };
  supportEmail: string;
  isProduction: boolean;
}

const dev: () => AppSettings = () => ({
  emailer: new MemoryEmailer(),
  host: BASE_URL || "http://localhost:8081",
  serverHost: SERVER_URL_HTTP || "http://localhost:2567",
  logging: new DevLogging(),
  secret: readSecret("secret_key"),
  googleAuth: {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: readSecret("google_client_secret"),
  },
  supportEmail: "portmars@asu.edu",
  isProduction: false,
});

const staging: () => AppSettings = () => {
  const devSettings = dev();
  const mailProvider = process.env.EMAIL_PROVIDER?.trim() || "mailgun";
  let emailer: Emailer;
  if (mailProvider === "resend") {
    const apiKey = readSecret("resend_api_key");
    const verification = process.env.RESEND_VERIFICATION_TEMPLATE_ID?.trim();
    const tournamentReminder = process.env.RESEND_TOURNAMENT_REMINDER_TEMPLATE_ID?.trim();
    if (!apiKey || !verification || !tournamentReminder) {
      throw new Error("Resend requires resend_api_key and both Resend template IDs");
    }
    const from = process.env.RESEND_FROM?.trim() || "Port of Mars <noreply@portofmars.asu.edu>";
    emailer = new ResendEmailer(
      {
        apiKey,
        from,
        replyTo: devSettings.supportEmail,
        templateIds: { verification, tournamentReminder },
      },
      devSettings.logging.getLogger(__filename)
    );
  } else if (mailProvider === "mailgun") {
    emailer = new MailgunEmailer({ api_key: readSecret("mail_api_key"), domain: "mg.comses.net" });
  } else {
    throw new Error("EMAIL_PROVIDER must be mailgun or resend");
  }
  return {
    ...devSettings,
    emailer,
    host: BASE_URL || "https://staging.portofmars.asu.edu",
    serverHost: BASE_URL || "https://staging.portofmars.asu.edu",
  };
};

const prod: () => AppSettings = () => {
  const stagingSettings = staging();
  return {
    ...stagingSettings,
    host: BASE_URL || "https://portofmars.asu.edu",
    serverHost: BASE_URL || "https://portofmars.asu.edu",
    isProduction: true,
  };
};

function getSettings(): AppSettings {
  const env = process.env.NODE_ENV;
  if (["development", "test"].includes(env || "")) {
    return dev();
  } else if (env === "staging") {
    return staging();
  }
  return prod();
}

export function getLogger(filename: string): LogService {
  return settings.logging.getLogger(filename);
}

export const settings: AppSettings = getSettings();
