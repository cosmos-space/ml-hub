import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";

const smtpUser = process.env.SMTP_USER;   // your Gmail address
const smtpPass = process.env.SMTP_PASS;   // your Gmail app password
const from = process.env.EMAIL_FROM || smtpUser || "no-reply@example.com";

// Simple text log file under project root
const emailLogPath = path.join(process.cwd(), "email.log");

function appendEmailLog(entry: {
  to: string;
  subject: string;
  success: boolean;
  error?: string;
  messageId?: string;
}) {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] to="${entry.to}" subject="${entry.subject}" success=${entry.success}` +
    (entry.messageId ? ` messageId=${entry.messageId}` : "") +
    (entry.error ? ` error=${entry.error}` : "") +
    "\n";

  try {
    fs.appendFileSync(emailLogPath, line, { encoding: "utf8" });
  } catch (e) {
    // Don't crash app if logging fails; just warn
    console.warn("Failed to write email.log:", e);
  }
}

const transporter =
  smtpUser && smtpPass
    ? nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      })
    : null;

export async function sendEmail(to: string, subject: string, html: string) {
  if (!transporter) {
    console.warn("SMTP_USER/SMTP_PASS not set, skipping email.");
    appendEmailLog({
      to,
      subject,
      success: false,
      error: "SMTP not configured",
    });
    return;
  }

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });
    console.log("Email sent successfully:", info.messageId);
    appendEmailLog({
      to,
      subject,
      success: true,
      messageId: info.messageId,
    });
    return info;
  } catch (error: any) {
    console.error("Failed to send email:", error);
    appendEmailLog({
      to,
      subject,
      success: false,
      error: String(error?.message || error),
    });
    throw error;
  }
}
