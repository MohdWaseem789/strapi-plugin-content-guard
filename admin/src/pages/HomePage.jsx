import React, { useCallback, useEffect, useId, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Typography,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  Loader,
  EmptyStateLayout,
} from '@strapi/design-system';
import { ArrowClockwise, WarningCircle, ExternalLink } from '@strapi/icons';
import { Layouts, Page, useFetchClient } from '@strapi/strapi/admin';
import { Link as RouterLink } from 'react-router-dom';
import pluginId from '../pluginId';

const toneLabel = {
  danger: 'Expired — needs action',
  warning: 'Expiring soon',
  secondary: 'Review due',
};

const Section = ({ title, count, tone, rows, emptyLabel, captionId }) => (
  <Box
    background="neutral0"
    padding={4}
    hasRadius
    shadow="filterShadow"
    marginBottom={4}
    as="section"
    aria-labelledby={captionId}
  >
    <Flex justifyContent="space-between" marginBottom={3} alignItems="center">
      <Typography variant="delta" id={captionId} as="h2">
        {title}
      </Typography>
      <Badge active={count > 0} aria-label={`${count} items in ${title}`}>
        {count}
      </Badge>
    </Flex>

    {rows.length === 0 ? (
      <Typography textColor="neutral600">{emptyLabel}</Typography>
    ) : (
      <Table colCount={6} rowCount={rows.length + 1}>
        <Thead>
          <Tr>
            <Th>
              <Typography variant="sigma">Content type</Typography>
            </Th>
            <Th>
              <Typography variant="sigma">Title</Typography>
            </Th>
            <Th>
              <Typography variant="sigma">Expires</Typography>
            </Th>
            <Th>
              <Typography variant="sigma">Review by</Typography>
            </Th>
            <Th>
              <Typography variant="sigma">Document ID</Typography>
            </Th>
            <Th>
              <Typography variant="sigma">Open</Typography>
            </Th>
          </Tr>
        </Thead>
        <Tbody>
          {rows.map((row) => (
            <Tr key={`${row.uid}-${row.documentId}`}>
              <Td>
                <Flex gap={2} alignItems="center">
                  <Badge>{row.displayName}</Badge>
                  {tone === 'danger' ? (
                    <WarningCircle
                      fill="danger600"
                      aria-hidden
                      focusable="false"
                    />
                  ) : null}
                  <Typography
                    variant="pi"
                    textColor="neutral600"
                    style={{
                      position: 'absolute',
                      width: 1,
                      height: 1,
                      padding: 0,
                      margin: -1,
                      overflow: 'hidden',
                      clip: 'rect(0,0,0,0)',
                      whiteSpace: 'nowrap',
                      border: 0,
                    }}
                  >
                    {toneLabel[tone]}
                  </Typography>
                </Flex>
              </Td>
              <Td>
                <Typography>{row.title}</Typography>
              </Td>
              <Td>
                <Typography textColor={tone === 'danger' ? 'danger600' : 'neutral800'}>
                  {row.expiresAt ? new Date(row.expiresAt).toLocaleString() : '—'}
                </Typography>
              </Td>
              <Td>
                <Typography>
                  {row.reviewBy ? new Date(row.reviewBy).toLocaleDateString() : '—'}
                </Typography>
              </Td>
              <Td>
                <Typography textColor="neutral600">{row.documentId}</Typography>
              </Td>
              <Td>
                {row.editPath ? (
                  <Typography
                    as={RouterLink}
                    to={row.editPath}
                    textColor="primary600"
                    aria-label={`Open ${row.title} in Content Manager`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    Edit
                    <ExternalLink aria-hidden focusable="false" width="0.75rem" height="0.75rem" />
                  </Typography>
                ) : (
                  <Typography textColor="neutral500">—</Typography>
                )}
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    )}
  </Box>
);

const HomePage = () => {
  const { get, post } = useFetchClient();
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [report, setReport] = useState(null);
  const statusId = useId();
  const errorId = useId();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await get(`/${pluginId}/health`);
      setReport(data);
      setStatusMessage(
        `Health report updated. Expired ${data.counts.expired}, expiring soon ${data.counts.dueSoon}, review due ${data.counts.reviewDue}.`
      );
    } catch (err) {
      setError(err?.message || 'Failed to load Content Guard health report');
      setStatusMessage('');
    } finally {
      setLoading(false);
    }
  }, [get]);

  useEffect(() => {
    load();
  }, [load]);

  const runScan = async () => {
    setScanning(true);
    setError(null);
    try {
      const { data } = await post(`/${pluginId}/scan`);
      await load();
      const digest = data?.result?.digest;
      const digestNote = digest?.sent
        ? ' Email digest sent.'
        : digest?.reason
          ? ` Digest not sent (${digest.reason}).`
          : '';
      setStatusMessage(
        `Scan finished. Unpublished ${data?.result?.unpublished ?? 0} expired entries.${digestNote}`
      );
    } catch (err) {
      setError(err?.message || 'Scan failed');
    } finally {
      setScanning(false);
    }
  };

  return (
    <Layouts.Root>
      <Page.Title>Content Guard</Page.Title>
      <Layouts.Header
        title="Content Guard"
        subtitle="Publish rules, expiry tracking, and review health for Community Edition"
        primaryAction={
          <Flex gap={2}>
            <Button
              variant="secondary"
              startIcon={<ArrowClockwise aria-hidden focusable="false" />}
              onClick={load}
              disabled={loading || scanning}
              aria-busy={loading}
            >
              Refresh
            </Button>
            <Button
              onClick={runScan}
              loading={scanning}
              disabled={loading}
              aria-busy={scanning}
            >
              Run scan now
            </Button>
          </Flex>
        }
      />
      <Layouts.Content>
        <div
          id={statusId}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            border: 0,
          }}
        >
          {statusMessage}
        </div>

        {loading && !report ? (
          <Flex justifyContent="center" padding={8} role="status" aria-live="polite">
            <Loader>Loading content health…</Loader>
          </Flex>
        ) : null}

        {error ? (
          <Box
            padding={4}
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

        {!loading && report ? (
          <>
            <Flex gap={4} wrap="wrap" marginBottom={4} role="group" aria-label="Health summary">
              <Box
                background="danger100"
                padding={4}
                hasRadius
                style={{ minWidth: 160 }}
                as="article"
                aria-label={`Expired: ${report.counts.expired}`}
              >
                <Typography variant="pi" textColor="danger700">
                  Expired
                </Typography>
                <Typography variant="alpha" as="p">
                  {report.counts.expired}
                </Typography>
              </Box>
              <Box
                background="warning100"
                padding={4}
                hasRadius
                style={{ minWidth: 160 }}
                as="article"
                aria-label={`Expiring soon: ${report.counts.dueSoon}`}
              >
                <Typography variant="pi" textColor="warning700">
                  Expiring soon
                </Typography>
                <Typography variant="alpha" as="p">
                  {report.counts.dueSoon}
                </Typography>
              </Box>
              <Box
                background="secondary100"
                padding={4}
                hasRadius
                style={{ minWidth: 160 }}
                as="article"
                aria-label={`Review due: ${report.counts.reviewDue}`}
              >
                <Typography variant="pi" textColor="secondary700">
                  Review due
                </Typography>
                <Typography variant="alpha" as="p">
                  {report.counts.reviewDue}
                </Typography>
              </Box>
            </Flex>

            <Box background="neutral100" padding={4} hasRadius marginBottom={4}>
              <Typography variant="omega" textColor="neutral700" as="p">
                Tracking {report.config.contentTypes.length} content-type(s). Auto-unpublish:{' '}
                {report.config.autoUnpublish ? 'ON' : 'OFF'}. Digest:{' '}
                {report.config.digest?.enabled
                  ? `ON (${report.config.digest.recipientCount} recipient(s))`
                  : 'OFF'}
                . Fields: {report.config.fields.expiresAt} / {report.config.fields.reviewBy}.
                Configure runtime options under Settings → Content Guard.
              </Typography>
            </Box>

            {report.config.contentTypes.length === 0 ? (
              <EmptyStateLayout content="No draft & publish API content-types found yet. Create Announcement/Page/Service in Content-Type Builder, restart, then refresh." />
            ) : (
              <>
                <Section
                  title="Expired (still published)"
                  count={report.counts.expired}
                  tone="danger"
                  rows={report.expired}
                  emptyLabel="No expired published entries."
                  captionId="cg-expired-heading"
                />
                <Section
                  title="Expiring soon"
                  count={report.counts.dueSoon}
                  tone="warning"
                  rows={report.dueSoon}
                  emptyLabel="Nothing expiring in the warning window."
                  captionId="cg-duesoon-heading"
                />
                <Section
                  title="Review due / overdue"
                  count={report.counts.reviewDue}
                  tone="secondary"
                  rows={report.reviewDue}
                  emptyLabel="No reviews due in the warning window."
                  captionId="cg-review-heading"
                />
              </>
            )}
          </>
        ) : null}
      </Layouts.Content>
    </Layouts.Root>
  );
};

export default HomePage;
