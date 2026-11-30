
function duration(milliseconds) {
  if (!Number.isFinite(milliseconds)) return '—';
  if (milliseconds >= 1000) return (milliseconds / 1000).toFixed(2) + ' s';
  if (milliseconds > 0 && milliseconds < .01) return '<0.01 ms';
  return milliseconds.toFixed(milliseconds < 10 ? 2 : 1) + ' ms';
}

export function PipelineTimeline({ stages, selected, details, progress, onSelect }) {
  const events = progress?.stages ?? {};
  const live = progress?.mode === 'live';

  return <div className="timeline">
    {live && <div className="timeline-summary">
      <span>Server elapsed</span><strong className="numeric">{duration(progress.elapsedMs)}</strong>
    </div>}
    <ol className="trace-stages timing-stages" aria-label="Image processing stages">
      {stages.map(({ id, label, icon: Icon }) => {
        const event = events[id];
        const status = event?.status ?? (live ? 'pending' : 'untracked');
        const caption = status === 'running' ? 'Running' : status === 'pending' ? 'Pending' :
          status === 'failed' ? 'Failed · ' + duration(event.duration_ms) :
            status === 'complete' ? duration(event.duration_ms) : '—';
        return <li key={id}>
          <button type="button" aria-label={label} data-status={status} aria-current={id === selected ? 'step' : undefined}
            aria-controls={details} onClick={() => onSelect(id)}>
            <Icon size={16} aria-hidden="true" /><span>{label}<small className="numeric">{caption}</small></span>
          </button>
        </li>;
      })}
    </ol>
  </div>;
}

export function StageMetrics({ entry }) {
  if (!entry || entry.status === 'running') return null;
  const detail = entry.detail ?? {};
  const facts = [
    ['Processing time', duration(entry.duration_ms)],
    ['Output dimensions', detail.width && detail.height ? detail.width + ' × ' + detail.height + ' pixels' : null],
    ['Image tensor', detail.image_shape?.join(' × ')],
    ['Metadata values', detail.metadata_dimensions],
    ['Class scores', detail.classes],
    ['Activation map', detail.map_shape?.join(' × ')],
    ['Ranked candidates', detail.candidates],
  ].filter(([, value]) => value != null);
  return <dl className="trace-ranges stage-facts">
    {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}
