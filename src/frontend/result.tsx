import React from 'react';
import { Heading, Inline, Link, List, ListItem, Lozenge, SectionMessage, Stack, Text } from '@forge/react';
import type { RiskResult } from '../engine/score';

const APPEARANCE = { GO: 'success', CAUTION: 'moved', 'NO-GO': 'removed' } as const;

export const Result = ({ result, siteUrl }: { result: RiskResult; siteUrl: string }) => (
  <Stack space="space.150">
    <Inline space="space.100" alignBlock="center">
      <Heading size="xlarge">{String(result.score)}</Heading>
      <Lozenge appearance={APPEARANCE[result.verdict]} isBold>
        {result.verdict}
      </Lozenge>
    </Inline>
    {result.reasons.length === 0 ? (
      <Text>No risk factors found.</Text>
    ) : (
      <List type="unordered">
        {result.reasons.map((r) => (
          <ListItem key={`${r.sourceKey ?? r.component}-${r.label}`}>
            <Text>
              +{r.points} {r.label}
              {r.sourceKey ? ' · ' : ''}
              {r.sourceKey ? (
                <Link href={`${siteUrl}/browse/${r.sourceKey}`} openNewTab>
                  {r.sourceKey}
                </Link>
              ) : null}
            </Text>
          </ListItem>
        ))}
      </List>
    )}
    {result.summary ? (
      <Stack space="space.050">
        <Heading size="small">Summary</Heading>
        <Text>{result.summary}</Text>
      </Stack>
    ) : null}
    {result.notes.length > 0 ? (
      <SectionMessage appearance="warning">
        {result.notes.map((n) => (
          <Text key={n}>{n}</Text>
        ))}
      </SectionMessage>
    ) : null}
    <Text>Computed {new Date(result.computedAt).toLocaleString()}</Text>
  </Stack>
);
