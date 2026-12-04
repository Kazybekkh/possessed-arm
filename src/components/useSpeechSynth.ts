/**
 * Minimal hook for optional speech synthesis.
 * Opt-in only - requires a user gesture before speaking.
 */

import { useCallback } from 'react';

export function useSpeechSynth() {
  const synthSupported = typeof speechSynthesis !== 'undefined';

  const speak = useCallback(
    (text: string) => {
      if (!synthSupported) return;
      speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.rate = 0.9;
      utt.pitch = 0.7;
      utt.volume = 0.9;
      speechSynthesis.speak(utt);
    },
    [synthSupported],
  );

  return { speak, synthSupported };
}
