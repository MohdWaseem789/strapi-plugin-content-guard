import React, { useCallback, useEffect, useId, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Typography,
  Toggle,
  NumberInput,
  TextInput,
  Textarea,
  Loader,
  Field,
} from '@strapi/design-system';
import { Check } from '@strapi/icons';
import { Layouts, Page, useFetchClient, useNotification } from '@strapi/strapi/admin';
import pluginId from '../pluginId';

const defaultForm = {
  autoUnpublish: false,
  reviewWarningDays: 7,
  expiryWarningDays: 7,
  digestEnabled: false,
  digestEmails: '',
  onlyWhenIssues: true,
  includeManualScans: false,
  publishRulesJson: '{\n}\n',
};

const SettingsPage = () => {
  const { get, put } = useFetchClient();
  const { toggleNotification } = useNotification();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const formId = useId();
  const errorId = useId();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await get(`/${pluginId}/settings`);
      setMeta({
        trackedContentTypes: data.trackedContentTypes || [],
        fields: data.fields,
        cron: data.cron,
        contentTypes: data.contentTypes || [],
      });
      setForm({
        autoUnpublish: Boolean(data.autoUnpublish),
        reviewWarningDays: data.reviewWarningDays ?? 7,
        expiryWarningDays: data.expiryWarningDays ?? 7,
        digestEnabled: Boolean(data.digest?.enabled),
        digestEmails: Array.isArray(data.digest?.emails)
          ? data.digest.emails.join(', ')
          : '',
        onlyWhenIssues: data.digest?.onlyWhenIssues !== false,
        includeManualScans: Boolean(data.digest?.includeManualScans),
        publishRulesJson: JSON.stringify(data.publishRules || {}, null, 2),
      });
    } catch (err) {
      setError(err?.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, [get]);

  useEffect(() => {
    load();
  }, [load]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    let publishRules;
    try {
      publishRules = JSON.parse(form.publishRulesJson || '{}');
      if (typeof publishRules !== 'object' || Array.isArray(publishRules)) {
        throw new Error('publishRules must be a JSON object');
      }
    } catch (err) {
      setError(`Invalid publish rules JSON: ${err.message}`);
      setSaving(false);
      return;
    }

    try {
      await put(`/${pluginId}/settings`, {
        autoUnpublish: form.autoUnpublish,
        reviewWarningDays: form.reviewWarningDays,
        expiryWarningDays: form.expiryWarningDays,
        publishRules,
        digest: {
          enabled: form.digestEnabled,
          emails: form.digestEmails,
          onlyWhenIssues: form.onlyWhenIssues,
          includeManualScans: form.includeManualScans,
        },
      });
      toggleNotification({
        type: 'success',
        message: 'Content Guard settings saved',
      });
      await load();
    } catch (err) {
      const message =
        err?.response?.data?.error?.message || err?.message || 'Failed to save settings';
      setError(message);
      toggleNotification({ type: 'danger', message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layouts.Root>
      <Page.Title>Content Guard settings</Page.Title>
      <Layouts.Header
        title="Content Guard"
        subtitle="Runtime governance options (overrides config/plugins.ts for these fields)"
        primaryAction={
          <Button
            startIcon={<Check aria-hidden focusable="false" />}
            onClick={onSave}
            loading={saving}
            disabled={loading}
            form={formId}
            type="submit"
          >
            Save
          </Button>
        }
      />
      <Layouts.Content>
        {loading ? (
          <Flex justifyContent="center" padding={8} role="status" aria-live="polite">
            <Loader>Loading settings…</Loader>
          </Flex>
        ) : (
          <Box
            as="form"
            id={formId}
            onSubmit={onSave}
            background="neutral0"
            padding={6}
            hasRadius
            shadow="filterShadow"
            aria-describedby={error ? errorId : undefined}
          >
            {error ? (
              <Box
                padding={3}
                background="danger100"
                hasRadius
                marginBottom={4}
                role="alert"
                id={errorId}
                aria-live="assertive"
              >
                <Typography textColor="danger700">{error}</Typography>
              </Box>
            ) : null}

            <Typography variant="delta" as="h2" marginBottom={2}>
              Health windows
            </Typography>
            <Typography variant="pi" textColor="neutral600" as="p" marginBottom={4}>
              Tracked types: {(meta?.trackedContentTypes || []).join(', ') || 'none yet'}. Cron:{' '}
              {meta?.cron || 'n/a'} (file config). Fields {meta?.fields?.expiresAt} /{' '}
              {meta?.fields?.reviewBy}.
            </Typography>

            <Flex gap={4} wrap="wrap" marginBottom={6}>
              <Box style={{ minWidth: 220, flex: 1 }}>
                <Field.Root
                  name="expiryWarningDays"
                  hint="Days before expiresAt to list under Expiring soon"
                >
                  <Field.Label>Expiry warning days</Field.Label>
                  <NumberInput
                    name="expiryWarningDays"
                    value={form.expiryWarningDays}
                    onValueChange={(value) => updateField('expiryWarningDays', value ?? 0)}
                    aria-required="true"
                  />
                  <Field.Hint />
                </Field.Root>
              </Box>
              <Box style={{ minWidth: 220, flex: 1 }}>
                <Field.Root
                  name="reviewWarningDays"
                  hint="Days before reviewBy to list under Review due"
                >
                  <Field.Label>Review warning days</Field.Label>
                  <NumberInput
                    name="reviewWarningDays"
                    value={form.reviewWarningDays}
                    onValueChange={(value) => updateField('reviewWarningDays', value ?? 0)}
                    aria-required="true"
                  />
                  <Field.Hint />
                </Field.Root>
              </Box>
            </Flex>

            <Box marginBottom={6}>
              <Field.Root
                name="autoUnpublish"
                hint="When enabled, the daily cron unpublishes expired published entries"
              >
                <Flex alignItems="center" gap={3}>
                  <Toggle
                    checked={form.autoUnpublish}
                    onChange={(e) => updateField('autoUnpublish', e.target.checked)}
                    onLabel="ON"
                    offLabel="OFF"
                    aria-label="Auto-unpublish expired content"
                  />
                  <Box>
                    <Field.Label>Auto-unpublish expired content</Field.Label>
                    <Field.Hint />
                  </Box>
                </Flex>
              </Field.Root>
            </Box>

            <Typography variant="delta" as="h2" marginBottom={2}>
              Email digest
            </Typography>
            <Typography variant="pi" textColor="neutral600" as="p" marginBottom={4}>
              Requires a configured Strapi Email provider. Digests summarize expired, due-soon, and
              review-due entries after scans.
            </Typography>

            <Box marginBottom={4}>
              <Field.Root name="digestEnabled">
                <Flex alignItems="center" gap={3}>
                  <Toggle
                    checked={form.digestEnabled}
                    onChange={(e) => updateField('digestEnabled', e.target.checked)}
                    onLabel="ON"
                    offLabel="OFF"
                    aria-label="Enable email digest"
                  />
                  <Field.Label>Enable email digest</Field.Label>
                </Flex>
              </Field.Root>
            </Box>

            <Box marginBottom={4}>
              <Field.Root
                name="digestEmails"
                hint="Comma-separated addresses. No secrets are stored beyond these addresses."
              >
                <Field.Label>Digest recipients</Field.Label>
                <TextInput
                  name="digestEmails"
                  value={form.digestEmails}
                  onChange={(e) => updateField('digestEmails', e.target.value)}
                  placeholder="editor@example.com, ops@example.com"
                  aria-required={form.digestEnabled}
                  type="text"
                  autoComplete="email"
                />
                <Field.Hint />
              </Field.Root>
            </Box>

            <Flex gap={4} wrap="wrap" marginBottom={6}>
              <Field.Root name="onlyWhenIssues">
                <Flex alignItems="center" gap={3}>
                  <Toggle
                    checked={form.onlyWhenIssues}
                    onChange={(e) => updateField('onlyWhenIssues', e.target.checked)}
                    onLabel="ON"
                    offLabel="OFF"
                    aria-label="Only send digest when there are issues"
                  />
                  <Field.Label>Only send when there are issues</Field.Label>
                </Flex>
              </Field.Root>
              <Field.Root name="includeManualScans">
                <Flex alignItems="center" gap={3}>
                  <Toggle
                    checked={form.includeManualScans}
                    onChange={(e) => updateField('includeManualScans', e.target.checked)}
                    onLabel="ON"
                    offLabel="OFF"
                    aria-label="Also send digest after manual scans"
                  />
                  <Field.Label>Include manual “Run scan now”</Field.Label>
                </Flex>
              </Field.Root>
            </Flex>

            <Typography variant="delta" as="h2" marginBottom={2}>
              Publish rules (soft vs hard)
            </Typography>
            <Typography variant="pi" textColor="neutral600" as="p" marginBottom={4}>
              Use <strong>block</strong> for fields that must be filled before publish (hard stop).
              Use <strong>warn</strong> for soft guidance shown in Content Manager; publish is still
              allowed. Legacy string arrays are treated as block-only.
            </Typography>

            <Field.Root
              name="publishRulesJson"
              hint='Example: { "api::page.page": { "block": ["title","slug"], "warn": ["seo.metaTitle"] } }'
            >
              <Field.Label>Publish rules JSON</Field.Label>
              <Textarea
                name="publishRulesJson"
                value={form.publishRulesJson}
                onChange={(e) => updateField('publishRulesJson', e.target.value)}
                rows={12}
                style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
              />
              <Field.Hint />
            </Field.Root>

            <Flex marginTop={6} justifyContent="flex-end">
              <Button
                type="submit"
                startIcon={<Check aria-hidden focusable="false" />}
                loading={saving}
              >
                Save settings
              </Button>
            </Flex>
          </Box>
        )}
      </Layouts.Content>
    </Layouts.Root>
  );
};

export default SettingsPage;
