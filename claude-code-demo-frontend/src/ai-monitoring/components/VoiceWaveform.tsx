export default function VoiceWaveform() {
  return (
    <div className="voice-waveform" aria-hidden="true">
      <span className="bar" style={{ '--bar-max-h': '14px' } as React.CSSProperties} />
      <span className="bar" style={{ '--bar-max-h': '20px' } as React.CSSProperties} />
      <span className="bar" style={{ '--bar-max-h': '10px' } as React.CSSProperties} />
      <span className="bar" style={{ '--bar-max-h': '18px' } as React.CSSProperties} />
      <span className="bar" style={{ '--bar-max-h': '12px' } as React.CSSProperties} />
    </div>
  );
}
