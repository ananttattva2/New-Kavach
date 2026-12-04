# KAVACH — Phase 1

Secure login and role-aware dashboard foundation for KAVACH by AnanTTattva Private Limited.

## Local setup (PowerShell)

```powershell
Copy-Item .env.example .env.local
$env:MONGODB_URI="mongodb://127.0.0.1:27017/kavach"
$env:SESSION_SECRET="replace-with-a-cryptographically-random-secret-at-least-32-characters"
$env:SUPER_ADMIN_NAME="Your Name"
$env:SUPER_ADMIN_EMAIL="you@company.com"
$env:SUPER_ADMIN_PASSWORD="use-a-strong-unique-password"
```

Put `MONGODB_URI` and `SESSION_SECRET` into `.env.local` for the Next.js server. The `SUPER_ADMIN_*` variables only need to remain in the current PowerShell session while bootstrapping the first account.

```powershell
npm install
npm run create-super-admin
npm run dev
```

Open http://localhost:6001.

The bootstrap script refuses to overwrite an existing user. Passwords are hashed with bcrypt before storage; plaintext passwords are never stored.

## Sign-in OTP email

KAVACH requires a six-digit email code after the password is validated. Configure the `MAIL_CLIENT_ID`, `MAIL_CLIENT_SECRET`, `MAIL_TENANT_ID`, and `OTP_SENDER_EMAIL` variables in `.env`.

The Microsoft Entra application must have the Microsoft Graph `Mail.Send` **application** permission with tenant administrator consent. The configured sender must be an Exchange Online mailbox that the application is permitted to send from.

OTP codes expire after five minutes, are stored only as HMAC hashes, allow five verification attempts, and can be resent after one minute. A session cookie is created only after successful OTP verification.

## Administration invitations

Administrators can invite teammates from **Administration → User management**. The invited user receives a one-time link to set a password; invitations expire after 48 hours. Local development uses the current app origin. Set `APP_URL` to the canonical HTTPS application URL in production so invite links cannot be generated for an untrusted request host. Invitations use the same Microsoft Graph mail configuration as sign-in OTP messages.
