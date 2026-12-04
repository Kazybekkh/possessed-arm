/**
 * Push-to-talk speech recognition and optional speech synthesis.
 *
 * Uses the Web Speech API when available. Never listens on load.
 * Cancels recognition on release, interruption, or unmount.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

export type MicState = 'idle' | 'listening' | 'denied' | 'unsupported' | 'error';

export interface SpeechControls {
  micState: MicState;
  transcript: string;
  startListening: () => void;
  stopListening: () => void;
  supported: boolean;
  speak: (text: string) => void;
  synthSupported: boolean;
}

// Extend window for browser speech recognition
declare global {
  interface Window {
    SpeechRecognition: { new(): SpeechRecognitionInstance } | undefined;
    webkitSpeechRecognition: { new(): SpeechRecognitionInstance } | undefined;
  }
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventCompat) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventCompat) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionEventCompat {
  results: Array<Array<{ transcript: string }>>;
}

interface SpeechRecognitionErrorEventCompat {
  error: string;
}

type SpeechRecognitionCtor = { new(): SpeechRecognitionInstance } | undefined;

function getSpeechRecognition(): SpeechRecognitionCtor {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

export function useSpeech(onTranscript: (text: string) => void): SpeechControls {
  const SpeechRec = getSpeechRecognition();
  const supported = SpeechRec !== undefined;
  const synthSupported = typeof speechSynthesis !== 'undefined';

  const [micState, setMicState] = useState<MicState>(supported ? 'idle' : 'unsupported');
  const [transcript, setTranscript] = useState('');
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const activeRef = useRef(false);

  const stopListening = useCallback(() => {
    if (recRef.current && activeRef.current) {
      activeRef.current = false;
      recRef.current.stop();
    }
    setMicState(supported ? 'idle' : 'unsupported');
  }, [supported]);

  const startListening = useCallback(() => {
    if (!SpeechRec) {
      setMicState('unsupported');
      return;
    }
    if (activeRef.current) return;

    // Cancel any previous instance
    if (recRef.current) {
      recRef.current.abort();
    }

    const rec = new SpeechRec();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';
    recRef.current = rec;
    activeRef.current = true;
    setMicState('listening');
    setTranscript('');

    rec.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript ?? '';
      setTranscript(text);
      if (text) onTranscript(text);
    };

    rec.onerror = (event) => {
      activeRef.current = false;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicState('denied');
      } else if (event.error === 'aborted') {
        setMicState(supported ? 'idle' : 'unsupported');
      } else {
        setMicState('error');
      }
    };

    rec.onend = () => {
      activeRef.current = false;
      setMicState(supported ? 'idle' : 'unsupported');
    };

    try {
      rec.start();
    } catch {
      activeRef.current = false;
      setMicState('error');
    }
  }, [SpeechRec, onTranscript, supported]);

  // Cancel on unmount
  useEffect(() => {
    return () => {
      if (recRef.current && activeRef.current) {
        recRef.current.abort();
      }
    };
  }, []);

  const speak = useCallback((text: string) => {
    if (!synthSupported) return;
    speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.9;
    utt.pitch = 0.7;
    utt.volume = 0.9;
    speechSynthesis.speak(utt);
  }, [synthSupported]);

  return {
    micState,
    transcript,
    startListening,
    stopListening,
    supported,
    speak,
    synthSupported,
  };
}
