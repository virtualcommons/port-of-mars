import { randomUUID } from "crypto";
import { setTimeout as delay } from "timers/promises";
import * as nodemailer from "nodemailer";
import mailgunTransport from "nodemailer-mailgun-transport";
import { Resend } from "resend";
import type { LogService } from "@port-of-mars/server/services/logging";

interface EmailMessage {
  from: string;
  to: string;
  bcc?: string;
  subject: string;
  text: string;
  html: string;
}

interface EmailDelivery {
  template: "verification" | "tournamentReminder";
  variables: Record<string, string | number>;
  idempotencyKey?: string;
}

interface ResendOptions {
  apiKey: string;
  from: string;
  replyTo: string;
  templateIds: Record<EmailDelivery["template"], string>;
}

export interface Emailer {
  sendMail(content: EmailMessage, delivery?: EmailDelivery): Promise<void>;
  lastEmail?: EmailMessage;
}

export class MemoryEmailer implements Emailer {
  emails: Array<EmailMessage> = [];

  async sendMail(content: EmailMessage) {
    this.emails.push(content);
  }

  get lastEmail(): EmailMessage | undefined {
    return this.emails[this.emails.length - 1];
  }
}

export class MailgunEmailer implements Emailer {
  private readonly transport: ReturnType<typeof nodemailer.createTransport>;

  constructor(auth: { api_key: string; domain: string }) {
    this.transport = nodemailer.createTransport(
      mailgunTransport(
        auth.api_key ? { auth } : { auth: { api_key: "invalid-api-key", domain: "example.com" } }
      )
    );
  }

  async sendMail(content: EmailMessage): Promise<void> {
    await this.transport.sendMail(content);
  }
}

export class ResendEmailer implements Emailer {
  private readonly client: Resend;

  constructor(
    private readonly options: ResendOptions,
    private readonly logger: Pick<LogService, "info">
  ) {
    this.client = new Resend(options.apiKey);
  }

  async sendMail(message: EmailMessage, delivery?: EmailDelivery): Promise<void> {
    const { to, subject, html, text } = message;
    const payload = {
      from: this.options.from,
      to,
      replyTo: this.options.replyTo,
      ...(delivery
        ? {
            template: {
              id: this.options.templateIds[delivery.template],
              variables: delivery.variables,
            },
          }
        : { subject, html, text }),
    };
    const idempotencyKey = delivery?.idempotencyKey ?? randomUUID();

    for (let attempt = 0; ; attempt++) {
      const { data, error, headers } = await this.client.emails.send(payload, { idempotencyKey });
      if (!error) {
        this.logger.info("Resend accepted email %s", data.id);
        return;
      }

      const status = error.statusCode;
      const retryable =
        status === null || status === 429 || (typeof status === "number" && status >= 500);
      if (attempt === 2 || !retryable) {
        throw new Error(`Resend rejected email (${error.name}, HTTP ${status ?? "unavailable"})`);
      }
      const retryAfter = headers?.["retry-after"];
      const retryAfterMs = retryAfter
        ? /^\d+$/.test(retryAfter)
          ? Number(retryAfter) * 1000
          : Date.parse(retryAfter) - Date.now()
        : 0;
      // Let the caller retry later if Resend asks for a longer wait.
      if (retryAfterMs > 5000) {
        throw new Error(`Resend asked to retry email later (${error.name})`);
      }
      await delay(Math.max(500 * 2 ** attempt, retryAfterMs || 0));
    }
  }
}
