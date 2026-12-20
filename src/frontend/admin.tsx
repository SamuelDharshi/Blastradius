import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Button, Heading, Inline, Label, Link, SectionMessage, Stack, Text, Textfield, Toggle, useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import type { RiskResult } from '../engine/score';
import { Result } from './result';

interface State {
  settings: { projectKey: string; llmEnabled: boolean };
  seed: Record<string, string>;
  steps: number;
}

const Admin = () => {
  const context = useProductContext();
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState('');
  const [error, setError] = useState('');
  const [projectKey, setProjectKey] = useState('');
  const [issueKey, setIssueKey] = useState('');
  const [lines, setLines] = useState('240');
  const [result, setResult] = useState<RiskResult | null>(null);

  const refresh = async () => {
    const next = (await invoke('getState')) as State;
    setState(next);
    setProjectKey(next.settings.projectKey);
  };

  const guard = async (work: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    guard(refresh);
  }, []);

  const seed = () =>
    guard(async () => {
      await invoke('saveSettings', { projectKey });
      for (let step = 0; step < (state?.steps ?? 0); step++) {
        const r = (await invoke('seedStep', { step })) as { message: string; total: number };
        setLog(`${step + 1}/${r.total}: ${r.message}`);
      }
      await refresh();
      setLog('Sample data ready.');
    });

  const reset = () =>
    guard(async () => {
      let total = 0;
      for (let i = 0; i < 20; i++) {
        const r = (await invoke('resetStep')) as { deleted: number; finished: boolean };
        total += r.deleted;
        if (r.finished) break;
      }
      await refresh();
      setLog(`Deleted ${total} sample work items.`);
    });

  if (!state) return <Text>{error || 'Loading…'}</Text>;

  return (
    <Stack space="space.200">
      {error ? (
        <SectionMessage appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      ) : null}

      <Heading size="medium">Sample data</Heading>
      <Label labelFor="project">Project key</Label>
      <Textfield id="project" value={projectKey} onChange={(e: any) => setProjectKey(e.target.value)} />
      <Inline space="space.100">
        <Button appearance="primary" isDisabled={busy} onClick={seed}>Load sample data</Button>
        <Button isDisabled={busy} onClick={reset}>Remove sample data</Button>
      </Inline>
      {log ? <Text>{log}</Text> : null}
      {Object.entries(state.seed).map(([role, key]) => (
        <Text key={role}>
          {role} → <Link href={`/browse/${key}`} openNewTab>{key}</Link>
        </Text>
      ))}

      <Heading size="medium">Simulate pull request</Heading>
      <Label labelFor="issue">Work item key</Label>
      <Textfield id="issue" value={issueKey} onChange={(e: any) => setIssueKey(e.target.value)} />
      <Label labelFor="lines">Changed lines</Label>
      <Textfield id="lines" type="number" value={lines} onChange={(e: any) => setLines(e.target.value)} />
      <Button
        isDisabled={busy || !issueKey}
        onClick={() =>
          guard(async () => setResult((await invoke('simulate', { issueKey, changedLines: lines })) as RiskResult))
        }
      >
        Simulate
      </Button>
      {result && context ? <Result result={result} siteUrl={context.siteUrl} /> : null}

      <Heading size="medium">Settings</Heading>
      <Inline space="space.100" alignBlock="center">
        <Toggle
          id="llm"
          isChecked={state.settings.llmEnabled}
          onChange={(e: any) =>
            guard(async () => {
              await invoke('saveSettings', { llmEnabled: e.target.checked });
              await refresh();
            })
          }
        />
        <Label labelFor="llm">LLM summary (never changes the score)</Label>
      </Inline>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <Admin />
  </React.StrictMode>,
);
