import { BoltIcon } from './Icons.jsx';

export function LiveExplainStrip({ liveInfo }) {
  if (!liveInfo) return null;
  return (
    <div className="live-strip" aria-live="polite">
      <span className="live-badge">
        <BoltIcon size={12} /> Live · L{liveInfo.line}
      </span>
      <span className="live-tag">{liveInfo.tag}</span>
      <span className="live-text">{liveInfo.summary}</span>
    </div>
  );
}
