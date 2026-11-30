'use strict';

module.exports = ({ strapi }) => ({
  async sendHealthDigest(report, meta = {}) {
    const settings = await strapi.plugin('content-guard').service('settings').getEffective();
    const digest = settings.digest || {};

    if (!digest.enabled) {
      return { sent: false, reason: 'disabled' };
    }

    if (meta.source === 'manual' && !digest.includeManualScans) {
      return { sent: false, reason: 'manual-skipped' };
    }

    const emails = Array.isArray(digest.emails) ? digest.emails.filter(Boolean) : [];
    if (emails.length === 0) {
      return { sent: false, reason: 'no-recipients' };
    }

    const counts = report.counts || {
      expired: 0,
      dueSoon: 0,
      reviewDue: 0,
    };
    const unpublished = meta.unpublished ?? 0;
    const hasIssues =
      counts.expired > 0 || counts.dueSoon > 0 || counts.reviewDue > 0 || unpublished > 0;

    if (digest.onlyWhenIssues && !hasIssues) {
      return { sent: false, reason: 'no-issues' };
    }

    const emailPlugin = strapi.plugin('email');
    if (!emailPlugin) {
      strapi.log.warn('[content-guard] email plugin unavailable; digest not sent');
      return { sent: false, reason: 'email-plugin-missing' };
    }

    const lines = [
      'Content Guard health digest',
      `Generated: ${report.generatedAt || new Date().toISOString()}`,
      `Source: ${meta.source || 'scan'}`,
      '',
      `Expired (still published): ${counts.expired}`,
      `Expiring soon: ${counts.dueSoon}`,
      `Review due: ${counts.reviewDue}`,
      `Auto-unpublished this run: ${unpublished}`,
      '',
    ];

    const appendSection = (title, rows, dateKey) => {
      lines.push(title);
      if (!rows || rows.length === 0) {
        lines.push('  (none)');
      } else {
        for (const row of rows.slice(0, 25)) {
          const when = row[dateKey] ? new Date(row[dateKey]).toISOString() : '—';
          lines.push(`  - [${row.displayName}] ${row.title} (${row.documentId}) @ ${when}`);
        }
        if (rows.length > 25) {
          lines.push(`  … and ${rows.length - 25} more`);
        }
      }
      lines.push('');
    };

    appendSection('Expired', report.expired, 'expiresAt');
    appendSection('Expiring soon', report.dueSoon, 'expiresAt');
    appendSection('Review due', report.reviewDue, 'reviewBy');

    const text = lines.join('\n');
    const subject = `[Content Guard] ${counts.expired} expired · ${counts.dueSoon} due soon · ${counts.reviewDue} review due`;

    try {
      await emailPlugin.service('email').send({
        to: emails,
        subject,
        text,
        html: `<pre style="font-family: ui-monospace, monospace; white-space: pre-wrap;">${escapeHtml(
          text
        )}</pre>`,
      });
      strapi.log.info(`[content-guard] digest sent to ${emails.join(', ')}`);
      return { sent: true, recipients: emails };
    } catch (error) {
      strapi.log.error(`[content-guard] digest failed: ${error.message}`);
      return { sent: false, reason: 'send-failed', error: error.message };
    }
  },
});

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
