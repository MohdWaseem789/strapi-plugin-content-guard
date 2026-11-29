import React, { useCallback, useEffect, useState } from 'react';
import { Box, Typography, Flex, Badge, Loader } from '@strapi/design-system';
import { WarningCircle, Check, Cross } from '@strapi/icons';
import { useFetchClient } from '@strapi/strapi/admin';
import pluginId from '../pluginId';

/**
 * Strapi 5 Content Manager side panel.
 * Must return { title, content } | null (PanelComponent contract).
 */
const PublishChecksPanel = ({ model, documentId }) => {
  const { get } = useFetchClient();
  const [state, setState] = useState({ loading: false, data: null, error: null });

  const load = useCallback(async () => {
    if (!model || !documentId) {
      setState({ loading: false, data: null, error: null });
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const { data } = await get(`/${pluginId}/validate`, {
        params: { uid: model, documentId },
      });
      setState({ loading: false, data, error: null });
    } catch (err) {
      setState({
        loading: false,
        data: null,
        error: err?.message || 'Unable to load Content Guard checks',
      });
    }
  }, [get, model, documentId]);

  useEffect(() => {
    load();
  }, [load]);

  if (!documentId) {
    return null;
  }

  const { loading, data, error } = state;
  const hasRules =
    (data?.rules?.block?.length || 0) + (data?.rules?.warn?.length || 0) > 0;

  const content = (
    <Box as="section" aria-label="Content Guard publish checks">
      {loading ? (
        <Flex paddingTop={1} role="status" aria-live="polite">
          <Loader small>Checking publish rules…</Loader>
        </Flex>
      ) : null}

      {error ? (
        <Typography paddingTop={1} textColor="danger700" role="alert" as="p">
          {error}
        </Typography>
      ) : null}

      {!loading && !error && data && !hasRules ? (
        <Typography paddingTop={1} textColor="neutral600" as="p">
          No publish rules configured for this type.
        </Typography>
      ) : null}

      {!loading && !error && data && hasRules ? (
        <Box paddingTop={1}>
          <Flex gap={2} marginBottom={2} wrap="wrap">
            <Badge active={!data.canPublish}>
              {data.canPublish ? 'Ready to publish' : 'Blocked'}
            </Badge>
            {(data.missingWarn?.length || 0) > 0 ? (
              <Badge>Soft warnings: {data.missingWarn.length}</Badge>
            ) : null}
          </Flex>

          <RuleList
            title="Hard blocks (must fix before publish)"
            items={data.missingBlock}
            empty="No hard-block fields missing."
            tone="danger"
            Icon={Cross}
          />
          <RuleList
            title="Soft warnings (recommended)"
            items={data.missingWarn}
            empty="No soft-warning fields missing."
            tone="warning"
            Icon={WarningCircle}
          />
          {data.canPublish && (data.missingWarn?.length || 0) === 0 ? (
            <Flex gap={2} alignItems="center" marginTop={2}>
              <Check fill="success600" aria-hidden focusable="false" />
              <Typography textColor="success700" as="p">
                All configured checks passed.
              </Typography>
            </Flex>
          ) : null}
        </Box>
      ) : null}
    </Box>
  );

  return {
    title: 'Content Guard',
    content,
  };
};

const RuleList = ({ title, items, empty, tone, Icon }) => (
  <Box marginTop={2}>
    <Typography variant="pi" fontWeight="bold" as="h4">
      {title}
    </Typography>
    {(items || []).length === 0 ? (
      <Typography variant="pi" textColor="neutral600" as="p">
        {empty}
      </Typography>
    ) : (
      <Box as="ul" paddingLeft={3} marginTop={1} style={{ listStyle: 'disc' }}>
        {items.map((path) => (
          <Box as="li" key={path} marginBottom={1}>
            <Flex gap={2} alignItems="center">
              <Icon
                fill={tone === 'danger' ? 'danger600' : 'warning600'}
                aria-hidden
                focusable="false"
              />
              <Typography
                variant="pi"
                textColor={tone === 'danger' ? 'danger700' : 'warning700'}
              >
                Missing: {path}
              </Typography>
            </Flex>
          </Box>
        ))}
      </Box>
    )}
  </Box>
);

export default PublishChecksPanel;
