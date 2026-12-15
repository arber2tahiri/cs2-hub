type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export type SendEmailResult = { delivered: boolean; provider: string; preview?: string };

/**
 * Email delivery adapter.
 *
 * Resend is used when RESEND_API_KEY is configured. Without it, the message is
 * logged and the caller receives a clearly-labelled preview (used for local
 * password-reset flows). No e-mail is ever silently discarded as if sent.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "CS2 HUB <noreply@cs2hub.gg>";

  if (!apiKey) {
    console.info(`[email:preview] to=${input.to} subject=${input.subject}`);
    return { delivered: false, provider: "preview", preview: input.text ?? input.html };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("[email] provider error", res.status, await res.text());
      return { delivered: false, provider: "resend" };
    }
    return { delivered: true, provider: "resend" };
  } catch (error) {
    console.error("[email] request failed", error);
    return { delivered: false, provider: "resend" };
  }
}
