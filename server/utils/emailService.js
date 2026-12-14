/**
 * Send transactional emails using the Resend REST API.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    const error = new Error('Email service is not configured.');
    error.statusCode = 503;
    throw error;
  }

  const from = process.env.EMAIL_FROM || 'onboarding@resend.dev';

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    const error = new Error(
      `Failed to send email via Resend (HTTP ${response.status})${errorBody ? `: ${errorBody}` : ''}`
    );
    error.statusCode = 502;
    throw error;
  }

  return response.json();
};

const sendPasswordResetEmail = async ({ to, resetUrl }) => {
  const subject = 'StaffSync HRMS — Password Reset Request';
  const text = [
    'You requested a password reset for your StaffSync HRMS account.',
    '',
    `Reset your password using this link (valid for 15 minutes): ${resetUrl}`,
    '',
    'If you did not request this, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #1e293b;">
      <div style="background: #0f294a; color: #ffffff; padding: 18px 24px; border-radius: 12px 12px 0 0;">
        <h2 style="margin: 0; font-size: 18px;">StaffSync HRMS</h2>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 12px 12px; background: #ffffff;">
        <h3 style="margin-top: 0; color: #0f294a;">Reset Your Password</h3>
        <p style="font-size: 14px; line-height: 1.6; color: #475569;">
          We received a request to reset the password for your StaffSync account. Click the button below to choose a new password. This link expires in <strong>15 minutes</strong> and can only be used once.
        </p>
        <div style="margin: 24px 0; text-align: center;">
          <a href="${resetUrl}" style="display: inline-block; background: #0d9488; color: #ffffff; text-decoration: none; font-weight: 600; padding: 12px 24px; border-radius: 8px; font-size: 14px;">
            Reset Password
          </a>
        </div>
        <p style="font-size: 12px; color: #64748b; word-break: break-all;">
          If the button does not work, copy and paste this URL into your browser:<br />
          ${resetUrl}
        </p>
        <p style="font-size: 12px; color: #94a3b8; margin-bottom: 0;">
          If you did not request a password reset, no action is needed and your password remains unchanged.
        </p>
      </div>
    </div>
  `;

  return emailService.sendEmail({ to, subject, html, text });
};

const emailService = {
  sendEmail,
  sendPasswordResetEmail,
};

module.exports = emailService;
