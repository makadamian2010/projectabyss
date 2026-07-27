import { useSyncExternalStore, useCallback } from 'react';
import { audioEngine } from '../audio/AudioEngine';

/** Mute toggle + volume slider bound to the audio engine master gain. */
export function AudioControls({ compact }: { compact?: boolean }) {
  const subscribe = useCallback((cb: () => void) => audioEngine.subscribe(cb), []);
  const volume = useSyncExternalStore(subscribe, () => audioEngine.volume);
  const muted = useSyncExternalStore(subscribe, () => audioEngine.muted);

  const effectivelySilent = muted || volume === 0;

  return (
    <div className={`holo-panel pointer-events-auto flex items-center gap-2 font-mono ${compact ? 'px-2 py-1.5' : 'px-3 py-2'}`}>
      <button
        aria-label={effectivelySilent ? 'Unmute ocean sounds' : 'Mute ocean sounds'}
        aria-pressed={muted}
        onClick={() => audioEngine.toggleMuted()}
        className={`holo-button px-2 py-1 text-xs font-bold tracking-wider shrink-0 ${effectivelySilent ? '' : 'active'}`}
        title={effectivelySilent ? 'Unmute' : 'Mute'}
      >
        {effectivelySilent ? (
          /* muted speaker */
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        ) : (
          /* speaker with waves */
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        )}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(volume * 100)}
        onChange={e => {
          const v = Number(e.target.value) / 100;
          audioEngine.setVolume(v);
          if (v > 0 && audioEngine.muted) audioEngine.setMuted(false);
        }}
        aria-label="Ocean sound volume"
        className={`holo-slider ${compact ? 'w-20' : 'w-24'}`}
      />
    </div>
  );
}
