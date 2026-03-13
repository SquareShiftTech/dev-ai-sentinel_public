import { useEffect, useState } from 'react';

interface VoiceInputButtonProps {
  isListening: boolean;
  isSupported: boolean;
  disabled?: boolean;
  onToggle: () => void;
  errorMessage?: string | null;
}

export default function VoiceInputButton({
  isListening,
  isSupported,
  disabled,
  onToggle,
  errorMessage,
}: VoiceInputButtonProps) {
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    if (errorMessage) {
      setShowError(true);
      const timer = setTimeout(() => setShowError(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  const btnClass = [
    'voice-btn',
    isListening ? 'voice-btn--listening' : '',
    showError ? 'voice-btn--error' : '',
    !isSupported ? 'voice-btn--unsupported' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const ariaLabel = !isSupported
    ? 'Voice input not supported'
    : isListening
    ? 'Stop listening'
    : 'Start voice input';

  return (
    <button
      className={btnClass}
      onClick={isSupported ? onToggle : undefined}
      disabled={!isSupported || disabled}
      aria-label={ariaLabel}
      title={!isSupported ? 'Voice input requires Chrome or Edge' : ariaLabel}
      style={{ position: 'relative' }}
    >
      {isListening && <span className="voice-pulse-ring" />}
      {showError && errorMessage && (
        <span className="voice-error-tooltip">{errorMessage}</span>
      )}
      {/* Inline mic SVG */}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="23" />
        <line x1="8" y1="23" x2="16" y2="23" />
      </svg>
    </button>
  );
}
