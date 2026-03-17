# Email Templates

This folder contains the Handlebars (`.hbs`) templates used for sending emails in the system.

## Important Note regarding Database Sync

The application reads email templates from the **Database** (`email_templates` table), NOT directly from these files at runtime. These files act as the "source of truth" for development.

**Whenever you modify any `.hbs` file in this directory, you MUST run the following command to sync your changes to the database:**

```bash
npm run db:update
```
(or `npm run db:sync-templates` if you only want to sync templates without pushing schema changes)

If you do not run this command, your changes will be saved to disk but will **not** be reflected in the sent emails.

## Template Contract (Body-only)

`email_templates.body` must contain only the email content block (body-only).

- Do include: the message content (`.content`), variables (`{{...}}`), and inline styles when needed.
- Do not include: `<html>`, `<head>`, `<body>`, embedded global `.header`/`.footer`, or institutional logo image.

Global layout and branding are injected centrally using `GLOBAL_HEADER` + `body` + `GLOBAL_FOOTER`.

## Available Templates

- `verification-code.hbs`: OTP Verification email.
- `package-received.hbs`: Notification when package arrives in Miami (Slug: `received-package`).
- `package-in-deposit.hbs`: Notification when package arrives in Asuncion (Slug: `package-in-deposit`).
- `package-in-deposit-auto-delivery.hbs`: Notification when a consolidated auto delivery is created automatically for packages in Asuncion, including differentiated totals by payment method (Slug: `package-in-deposit-auto-delivery`).
- `retraso-aduana.hbs`: Notification for shipping delays (Slug: `delayed-shipping`).
- `invoice.hbs`: Digital Invoice email.

## Styling

Since these emails are viewed in various email clients (Gmail, Outlook, Apple Mail, etc.), use inline CSS for all styling. Avoid using external stylesheets or `<style>` blocks in the head if possible (though some clients support them, inline is safest).
