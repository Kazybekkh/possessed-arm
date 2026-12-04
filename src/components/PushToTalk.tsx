/**
 * Push-to-talk control for speech recognition.
 * Hold to listen, release to send transcript.
 * Shows mic state clearly and keeps typed input usable when unsupported.
 */

import { useCallback, useEffect, useRef } from 'react';
import { useSpeech, type MicState } from './useSpeech.js';

interface PushToTalkProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
  speechEnabled: boolean;
  onSpeechToggle: (enabled: boolean) => void;
}

function micLabel(state: MicState): string {
  switch (state) {
    case 'listening': return 'Listening...';
    case 'denied': return 'Mic access denied';
    case 'unsupported': return 'Speech unavailable';
    case 'error': return 'Mic error';
    default: return 'Hold to speak';
  }
}

function micIcon(state: MicState): string {
  switch (state) {
    case 'listening': return '...';
    case 'denied': return 'x';
    case 'unsupported': return '-';
    default: return 'mic';
  }
}

export function PushToTalk({ onTranscript, disabled, speechEnabled, onSpeechToggle }: PushToTalkProps) {
  const { micState, startListening, stopListening, supported, synthSupported } = useSpeech(onTranscript);
  const holdingRef = useRef(false);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      if (disabled || !supported) return;
      holdingRef.current = true;
      startListening();
    },
    [disabled, supported, startListening],
  );

  const handlePointerUp = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    stopListening();
  }, [stopListening]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !holdingRef.current) {
        e.preventDefault();
        if (disabled || !supported) return;
        holdingRef.current = true;
        startListening();
      }
    },
    [disabled, supported, startListening],
  );

  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        if (!holdingRef.current) return;
        holdingRef.current = false;
        stopListening();
      }
    },
    [stopListening],
  );

  // Safety: stop if disabled
  useEffect(() => {
    if (disabled && holdingRef.current) {
      holdingRef.current = false;
      stopListening();
    }
  }, [disabled, stopListening]);

  const isListening = micState === 'listening';
  const isDenied = micState === 'denied';
  const isUnsupported = micState === 'unsupported';

  return (
    <div className="ptt-section">
      {/* Push-to-talk button */}
      <button
        type="button"
        className={`ptt-btn ${isListening ? 'ptt-active' : ''} ${isDenied || isUnsupported ? 'ptt-disabled' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        disabled={disabled || isUnsupported}
        aria-label={micLabel(micState)}
        aria-pressed={isListening}
        title={
          isUnsupported
            ? 'Speech recognition is not supported in this browser'
            : isDenied
            ? 'Microphone access was denied. Allow mic access and reload.'
            : 'Hold to speak your command'
        }
      >
        <span className="ptt-icon" aria-hidden="true">
          {micIcon(micState)}
        </span>
        <span className="ptt-label">{micLabel(micState)}</span>
      </button>

      {/* Mic state feedback */}
      <div className="mic-status" aria-live="polite" role="status">
        {isDenied && (
          <span className="mic-denied">
            Microphone access denied. Allow access in browser settings and reload.
          </span>
        )}
        {isUnsupported && (
          <span className="mic-unsupported">
            Speech recognition is not available. Use the text input.
          </span>
        )}
        {isListening && (
          <span className="mic-listening">Listening - release to send</span>
        )}
      </div>

      {/* Browser privacy notice */}
      {supported && (
        <p className="mic-notice">
          Speech recognition may use your browser provider's services.
        </p>
      )}

      {/* Optional speech synthesis toggle */}
      {synthSupported && (
        <label className="speech-toggle" aria-label="Enable spoken ghost replies">
          <input
            type="checkbox"
            checked={speechEnabled}
            onChange={(e) => onSpeechToggle(e.target.checked)}
          />
          <span>Speak ghost replies</span>
        </label>
      )}
    </div>
  );
}
