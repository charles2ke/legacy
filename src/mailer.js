import nodemailer from 'nodemailer';

// Nodemailer's own timeouts apply to each step of a send separately and allow
// minutes in total, so a whole send is also abandoned after this long.
export const SEND_TIMEOUT_MS = 30 * 1000;

export function createMailer(config, { logger = console, sendTimeoutMs = SEND_TIMEOUT_MS } = {}) {
  const transport = config.smtp ? nodemailer.createTransport(config.smtp) : null;
  const send = (message) =>
    transport.sendMail({ from: config.smtp.from, ...message, signal: AbortSignal.timeout(sendTimeoutMs) });

  return {
    configured: Boolean(transport || config.devRecoveryLog),
    async sendPasswordReset(email, token) {
      const resetUrl = new URL('/reset.html', config.appBaseUrl);
      resetUrl.searchParams.set('token', token);
      if (transport) {
        return send({
          to: email,
          subject: 'Reset your Legacy password',
          text: `Use this single-use link within 30 minutes to reset your password:\n\n${resetUrl}\n\nIf you did not request this, ignore this message.`,
        });
      }
      if (config.devRecoveryLog) {
        logger.info(`[local recovery only] ${email}: ${resetUrl}`);
        return null;
      }
      throw new Error('Password recovery delivery is not configured');
    },
    // Sent only through SMTP. The moderator's feedback and identity stay in
    // the application, where the owner reads them after signing in.
    async sendProfileDecision(email, { decision, name, slug }) {
      if (!transport) return null;
      if (decision === 'approved') {
        const profileUrl = new URL('/profile.html', config.appBaseUrl);
        profileUrl.searchParams.set('slug', slug);
        return send({
          to: email,
          subject: 'Your Legacy profile is published',
          text: `A moderator approved your profile "${name}". It is now public:\n\n${profileUrl}\n\nLater edits are reviewed before they replace this version, and you can unpublish it from your dashboard at any time.`,
        });
      }
      const dashboardUrl = new URL('/dashboard.html', config.appBaseUrl);
      return send({
        to: email,
        subject: 'Changes requested for your Legacy profile',
        text: `A moderator asked for changes to your profile "${name}". Sign in to read their feedback, then edit the draft and submit it again:\n\n${dashboardUrl}`,
      });
    },
  };
}
