/**
 * Text command panel with ghost feedback, source status, and example commands.
 * Connects to local parser and optionally the cloud API.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { parseCommand, EXAMPLE_COMMANDS } from '../engine/parser.js';
import type { NormalizedPlan } from '../engine/plan.js';
import { validatePlan } from '../engine/plan.js';

export type CommandSource = 'local' | 'cloud' | null;

export interface CommandResult {
  reply: string;
  plan: NormalizedPlan | null;
  source: CommandSource;
  examples?: string[];
}

export interface CommandPanelProps {
  onCommand: (result: CommandResult) => void;
  onSubmitReady?: (submit: (text: string) => void) => void;
  disabled?: boolean;
  speechEnabled?: boolean;
  onSpeechToggle?: (enabled: boolean) => void;
}

const API_TIMEOUT_MS = 7000;

async function callCloudApi(text: string): Promise<CommandResult | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), API_TIMEOUT_MS);
    const res = await fetch('/api/possess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: text }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return null;

    const raw: unknown = await res.json();
    const validation = validatePlan(raw);
    if (!validation.ok) return null;

    const rawObj = raw as Record<string, unknown>;
    return {
      reply: typeof rawObj['reply'] === 'string' ? rawObj['reply'] : validation.plan.reply,
      plan: validation.plan,
      source: 'cloud',
    };
  } catch {
    return null;
  }
}

export function CommandPanel({ onCommand, onSubmitReady, disabled, speechEnabled, onSpeechToggle }: CommandPanelProps) {
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'thinking' | 'done'>('idle');
  const [lastResult, setLastResult] = useState<CommandResult | null>(null);
  const cloudAvailableRef = useRef<boolean | null>(null);
  const [cloudDisplay, setCloudDisplay] = useState<boolean | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setInput('');
      setStatus('thinking');
      let result: CommandResult | null = null;

      // Try cloud first
      if (cloudAvailableRef.current !== false) {
        result = await callCloudApi(trimmed);
        if (result) {
          cloudAvailableRef.current = true;
          setCloudDisplay(true);
        } else {
          cloudAvailableRef.current = false;
          setCloudDisplay(false);
        }
      }

      // Fall back to local parser
      if (!result) {
        const parsed = parseCommand(trimmed);
        if (parsed.kind === 'success') {
          result = { reply: parsed.plan.reply, plan: parsed.plan, source: 'local' };
        } else {
          result = { reply: parsed.reply, plan: null, source: 'local', examples: parsed.examples };
        }
      }

      setLastResult(result);
      setStatus('done');
      onCommand(result);
    },
    [onCommand],
  );

  // Expose submit for push-to-talk injection
  useEffect(() => {
    onSubmitReady?.(submit);
  }, [submit, onSubmitReady]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submit(input);
  };

  const handleExample = (cmd: string) => {
    setInput(cmd);
    void submit(cmd);
  };

  return (
    <div className="command-panel" aria-label="Command interface">
      {/* Ghost reply */}
      <div className="ghost-reply" aria-live="polite" aria-atomic="true" role="status">
        {status === 'thinking' && (
          <span className="ghost-thinking">The ghost stirs...</span>
        )}
        {status === 'done' && lastResult && (
          <>
            <span className="ghost-quote">{lastResult.reply}</span>
            <span className="source-badge" aria-label={`Response source: ${lastResult.source}`}>
              {lastResult.source === 'cloud' ? 'AI' : 'local'}
            </span>
          </>
        )}
      </div>

      {/* Command form */}
      <form className="command-form" onSubmit={handleSubmit}>
        <label className="command-label" htmlFor="ghost-command">
          Command the ghost
        </label>
        <div className="command-row">
          <input
            id="ghost-command"
            ref={inputRef}
            type="text"
            className="command-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a command..."
            disabled={disabled || status === 'thinking'}
            autoComplete="off"
            maxLength={200}
            aria-label="Type a command to the ghost"
          />
          <button
            type="submit"
            className="command-submit"
            disabled={disabled || status === 'thinking' || !input.trim()}
            aria-label="Send command"
          >
            Send
          </button>
        </div>
      </form>

      {/* Example commands */}
      <div className="examples-section" aria-label="Example commands">
        <span className="examples-label">Try:</span>
        <ul className="examples-list" role="list">
          {EXAMPLE_COMMANDS.map((cmd) => (
            <li key={cmd}>
              <button
                type="button"
                className="example-btn"
                onClick={() => handleExample(cmd)}
                disabled={disabled || status === 'thinking'}
                aria-label={`Try command: ${cmd}`}
              >
                {cmd}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Unknown command hint */}
      {lastResult?.examples && lastResult.examples.length > 0 && (
        <div className="unknown-hint" role="alert">
          <p>Supported commands:</p>
          <ul>
            {lastResult.examples.map((e) => (
              <li key={e}>
                <button
                  type="button"
                  className="example-btn"
                  onClick={() => handleExample(e)}
                >
                  {e}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Speech toggle */}
      {onSpeechToggle !== undefined && (
        <label className="speech-toggle" aria-label="Enable spoken ghost replies">
          <input
            type="checkbox"
            checked={speechEnabled ?? false}
            onChange={(e) => onSpeechToggle(e.target.checked)}
          />
          <span>Speak replies</span>
        </label>
      )}

      {/* Source status */}
      <div className="source-status" aria-label="Interpretation source">
        {cloudDisplay === true && <span className="cloud-active">AI connected</span>}
        {cloudDisplay === false && <span className="cloud-offline">Local mode</span>}
      </div>
    </div>
  );
}
