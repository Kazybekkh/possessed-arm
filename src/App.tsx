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
          <span className="skull-icon" aria-hidden="true">💀</span>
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
            speechEnabled={speechEnabled}
            onSpeechToggle={setSpeechEnabled}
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
