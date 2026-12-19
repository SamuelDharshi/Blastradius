import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Button, Inline, Label, SectionMessage, Spinner, Stack, Text, Textfield, useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import type { RiskResult } from '../engine/score';
import { Result } from './result';

const Panel = () => {
  const context = useProductContext();
  const [result, setResult] = useState<RiskResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [lines, setLines] = useState('');

  const run = async (name: string, payload: Record<string, unknown>) => {
    setBusy(true);
    setError('');
    try {
      setResult((await invoke(name, payload)) as RiskResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    run('getRisk', {});
  }, []);

  return (
    <Stack space="space.150">
      {error ? (
        <SectionMessage appearance="error" title="Could not score this item">
          <Text>{error}</Text>
        </SectionMessage>
      ) : null}
      {busy ? <Spinner /> : null}
      {result && context ? <Result result={result} siteUrl={context.siteUrl} /> : null}
      {!busy && !result && !error ? <Text>No score yet.</Text> : null}
      <Button isDisabled={busy} onClick={() => run('getRisk', { recompute: true })}>
        Recompute
      </Button>
      <Label labelFor="lines">Changed lines</Label>
      <Inline space="space.100">
        <Textfield id="lines" type="number" value={lines} onChange={(e: any) => setLines(e.target.value)} />
        <Button isDisabled={busy || lines === ''} onClick={() => run('simulate', { changedLines: lines })}>
          Simulate pull request
        </Button>
      </Inline>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <Panel />
  </React.StrictMode>,
);
