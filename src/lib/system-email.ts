import { transport } from "./mailer";

/**
 * Account emails (verify email, reset password) sent from the platform's own
 * mailbox: SYSTEM_EMAIL_FROM, or SMTP_USER. Without SMTP configured (local
 * development), the email is printed to the terminal so you can click the link.
 */
export async function sendSystemEmail(mail: { to: string; subject: string; text: string }) {
  if (!process.env.SMTP_HOST) {
    console.log(`\n--- Email to ${mail.to} (SMTP not configured, printing instead) ---\nSubject: ${mail.subject}\n\n${mail.text}\n---\n`);
    return;
  }
  await transport().sendMail({
    from: { name: "LeadHunter", address: process.env.SYSTEM_EMAIL_FROM || process.env.SMTP_USER! },
    ...mail,
  });
}
