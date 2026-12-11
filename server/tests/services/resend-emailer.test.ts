import { ResendEmailer } from "@port-of-mars/server/services/email/emailers";

const sender = "Port of Mars <noreply@portofmars.asu.edu>";
const message = {
  from: sender,
  to: "fixture@example.test",
  bcc: "portmars@asu.edu",
  subject: "[Port of Mars] Verify your email",
  html: "<p>Fallback email</p>",
  text: "Fallback email",
};
const verification = {
  template: "verification" as const,
  variables: {
    RECIPIENT_EMAIL: message.to,
    VERIFICATION_URL: "https://staging.portofmars.asu.edu/#/verify/fixture",
  },
};

describe("Resend emailer", () => {
  afterEach(() => jest.restoreAllMocks());

  function createEmailer() {
    return new ResendEmailer(
      {
        apiKey: "re_test_key",
        from: sender,
        replyTo: "portmars@asu.edu",
        templateIds: { verification: "verification-id", tournamentReminder: "reminder-id" },
      },
      { info: jest.fn() }
    );
  }

  it("uses the published template and retries a rate-limited send with the same key", async () => {
    const request = jest.spyOn(globalThis, "fetch");
    request
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ name: "rate_limit_exceeded", message: "Slow down", statusCode: 429 }),
          {
            status: 429,
            headers: { "content-type": "application/json", "retry-after": "0" },
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "email-id" }), {
          headers: { "content-type": "application/json" },
        })
      );

    await createEmailer().sendMail(message, verification);

    expect(request).toHaveBeenCalledTimes(2);
    const [, first] = request.mock.calls[0];
    const [, second] = request.mock.calls[1];
    expect(first?.headers).toBeDefined();
    const idempotencyKey = new Headers(first?.headers).get("idempotency-key");
    expect(idempotencyKey).toEqual(expect.any(String));
    expect(new Headers(second?.headers).get("idempotency-key")).toBe(idempotencyKey);

    const payload = JSON.parse(String(first?.body));
    expect(payload).toMatchObject({
      from: sender,
      to: message.to,
      reply_to: "portmars@asu.edu",
      template: { id: "verification-id", variables: verification.variables },
    });
    expect(payload).not.toHaveProperty("html");
    expect(payload).not.toHaveProperty("text");
    expect(payload).not.toHaveProperty("subject");
    expect(payload).not.toHaveProperty("bcc");
  });

  it("surfaces authentication errors without retrying", async () => {
    const request = jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({ name: "validation_error", message: "Invalid API key", statusCode: 401 }),
        {
          status: 401,
          headers: { "content-type": "application/json" },
        }
      )
    );

    await expect(createEmailer().sendMail(message, verification)).rejects.toThrow("HTTP 401");
    expect(request).toHaveBeenCalledTimes(1);
  });
});
