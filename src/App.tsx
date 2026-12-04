import { useState, useCallback, useRef } from 'react';
import { LabScene } from './components/LabScene.js';
import { CommandPanel, type CommandResult } from './components/CommandPanel.js';
import { PushToTalk } from './components/PushToTalk.js';
import { useSpeechSynth } from './components/useSpeechSynth.js';
import type { NormalizedPlan } from './engine/plan.js';
import './App.css';

export default function App() {
  const [currentPlan, setCurrentPlan] = useState<NormalizedPlan | null>(null);
  const [speechEnabled, setSpeechEnabled] = useState(false);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // submitRef lets PushToTalk inject transcripts into CommandPanel
  const submitRef = useRef<((text: string) => void) | null>(null);

  const handleTranscript = useCallback((text: string) => {
    submitRef.current?.(text);
  }, []);

  const { speak, synthSupported } = useSpeechSynth();

  const handleCommand = useCallback(
    (result: CommandResult) => {
      if (result.plan) {
        setCurrentPlan(result.plan);
      }
      if (speechEnabled && synthSupported && result.reply) {
        speak(result.reply);
      }
    },
    [speechEnabled, synthSupported, speak],
  );

  return (
    <div className="app-root">
      <header className="app-header">
        <h1 className="app-title">
          <span className="ghost-icon" aria-hidden="true">
            <svg width="0.85em" height="0.85em" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" style={{verticalAlign: 'middle', marginRight: '0.3em'}}>
              <path d="M16 2C9.373 2 4 7.373 4 14v12l3-2 3 2 3-2 3 2 3-2 3 2 3-2V14C26 7.373 20.627 2 16 2Z" fill="currentColor" opacity="0.85"/>
              <circle cx="12" cy="14" r="2" fill="#050305"/>
              <circle cx="20" cy="14" r="2" fill="#050305"/>
            </svg>
          </span>
          Possessed Arm
        </h1>
        <p className="app-subtitle">The ghost awaits your command...</p>
      </header>

      <main className="app-main">
        <section className="scene-section" aria-label="Haunted lab">
          <LabScene
            plan={currentPlan}
            reducedMotion={reducedMotion}
          />
        </section>

        <section className="controls-section" aria-label="Controls">
          <CommandPanel
            onCommand={handleCommand}
            onSubmitReady={(fn) => { submitRef.current = fn; }}
          />
          <PushToTalk
            onTranscript={handleTranscript}
            speechEnabled={speechEnabled}
            onSpeechToggle={setSpeechEnabled}
          />
        </section>
      </main>

      <footer className="app-footer">
        <p>
          SO-101 arm by{' '}
          <a href="https://github.com/TheRobotStudio/SO-ARM100" target="_blank" rel="noopener noreferrer">
            TheRobotStudio
          </a>{' '}
          (Apache 2.0). Simulation only - no hardware control.
        </p>
      </footer>
    </div>
  );
}
