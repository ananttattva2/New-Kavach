type GraphTokenResponse = {
  access_token?: string;
  error?: string;
};

function requireMailConfig() {
  const clientId = process.env.MAIL_CLIENT_ID;
  const clientSecret = process.env.MAIL_CLIENT_SECRET;
  const tenantId = process.env.MAIL_TENANT_ID;
  const senderEmail = process.env.OTP_SENDER_EMAIL;

  if (!clientId || !clientSecret || !tenantId || !senderEmail) {
    throw new Error("Microsoft Graph mail delivery is not fully configured.");
  }

  return { clientId, clientSecret, tenantId, senderEmail };
}

async function getGraphAccessToken() {
  const config = requireMailConfig();
  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    scope: "https://graph.microsoft.com/.default",
    grant_type: "client_credentials",
  });

  const response = await fetch(
    `https://login.microsoftonline.com/${encodeURIComponent(config.tenantId)}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    },
  );
  const data = (await response.json()) as GraphTokenResponse;
  if (!response.ok || !data.access_token) {
    throw new Error(`Microsoft Graph authentication failed${data.error ? ` (${data.error})` : ""}.`);
  }

  return { accessToken: data.access_token, senderEmail: config.senderEmail };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;",
    };
    return entities[character];
  });
}

export async function sendLoginOtpEmail({
  recipient,
  recipientName,
  code,
}: {
  recipient: string;
  recipientName: string;
  code: string;
}) {
  const { accessToken, senderEmail } = await getGraphAccessToken();
  const safeName = escapeHtml(recipientName);
  const safeCode = escapeHtml(code);

  const response = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(senderEmail)}/sendMail`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          subject: "Your KAVACH sign-in code",
          body: {
            contentType: "HTML",
            content: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#f2f6f4;font-family:Arial,sans-serif;color:#172b24;">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">Your KAVACH verification code expires in 5 minutes.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f2f6f4">
    <tr><td align="center" style="padding:28px 12px;">
      <!--[if mso]><table role="presentation" width="560" align="center" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff" style="max-width:560px;border:1px solid #d6e3db;border-radius:16px;border-collapse:separate;">
        <tr><td bgcolor="#183d30" style="padding:20px 24px;border-radius:15px 15px 0 0;color:#ffffff;">
          <p style="margin:0;font-size:20px;line-height:26px;font-weight:bold;letter-spacing:2px;">KAVACH</p>
          <p style="margin:3px 0 0;font-size:12px;line-height:17px;color:#d2eadb;">Audit Platform</p>
        </td></tr>
        <tr><td style="padding:26px 24px 24px;">
          <h1 style="margin:0 0 16px;font-size:24px;line-height:30px;color:#172b24;">Your sign-in code</h1>
          <p style="margin:0 0 6px;font-size:15px;line-height:23px;">Hello ${safeName},</p>
          <p style="margin:0 0 20px;font-size:15px;line-height:23px;color:#40574c;">Enter this code on the KAVACH sign-in screen.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr><td align="center" bgcolor="#eaf5ee" style="padding:16px 8px;border:1px solid #cadfd1;border-radius:12px;color:#174936;">
              <p style="margin:0 0 6px;font-size:12px;line-height:17px;font-weight:bold;">VERIFICATION CODE</p>
              <p dir="ltr" style="margin:0;font-family:Consolas,'Courier New',monospace;font-size:34px;line-height:42px;font-weight:bold;letter-spacing:3px;white-space:nowrap;">${safeCode}</p>
            </td></tr>
          </table>
          <p style="margin:16px 0 0;font-size:14px;line-height:21px;color:#40574c;">This code expires in <strong>5 minutes</strong>. Keep it private.</p>
          <p style="margin:8px 0 0;font-size:14px;line-height:21px;color:#40574c;">If you didn’t request this code, you can ignore this email.</p>
        </td></tr>
        <tr><td bgcolor="#f8faf9" style="padding:14px 24px;border-top:1px solid #e2ebe5;border-radius:0 0 15px 15px;font-size:12px;line-height:18px;color:#52675c;">AnanTTattva Private Limited</td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body></html>`,
          },
          toRecipients: [{ emailAddress: { address: recipient } }],
        },
        saveToSentItems: true,
      }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    let graphError = "";
    try {
      const data = (await response.json()) as { error?: { code?: string } };
      graphError = data.error?.code ? ` (${data.error.code})` : "";
    } catch {}
    throw new Error(`Microsoft Graph rejected the email${graphError}.`);
  }
}

export async function sendUserInviteEmail({
  recipient,
  recipientName,
  role,
  inviteUrl,
}: {
  recipient: string;
  recipientName: string;
  role: string;
  inviteUrl: string;
}) {
  const { accessToken, senderEmail } = await getGraphAccessToken();
  const safeName = escapeHtml(recipientName);
  const safeRole = escapeHtml(role);
  const safeUrl = escapeHtml(inviteUrl);

  const response = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(senderEmail)}/sendMail`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          subject: "You are invited to KAVACH",
          body: {
            contentType: "HTML",
            content: `<div style="font-family:Arial,sans-serif;color:#172B24;line-height:1.6"><p>Hello ${safeName},</p><p>You have been invited to KAVACH with the <strong>${safeRole}</strong> role.</p><p><a href="${safeUrl}" style="display:inline-block;background:#276749;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700">Accept invitation</a></p><p>This secure link expires in 48 hours and can only be used once. If you were not expecting this invitation, you can ignore this email.</p><p style="color:#5E7066">AnanTTattva Private Limited</p></div>`,
          },
          toRecipients: [{ emailAddress: { address: recipient } }],
        },
        saveToSentItems: true,
      }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    let graphError = "";
    try {
      const data = (await response.json()) as { error?: { code?: string } };
      graphError = data.error?.code ? ` (${data.error.code})` : "";
    } catch {}
    throw new Error(`Microsoft Graph rejected the invitation email${graphError}.`);
  }
}
