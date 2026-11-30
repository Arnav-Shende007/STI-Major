
function duration(milliseconds) {
  if (!Number.isFinite(milliseconds)) return '—';
  if (milliseconds >= 1000) return (milliseconds / 1000).toFixed(2) + ' s';
  if (milliseconds > 0 && milliseconds < .01) return '<0.01 ms';
  return milliseconds.toFixed(milliseconds < 10 ? 2 : 1) + ' ms';
}

export function PipelineTimeline({ stages, selected, details, progress, interrupted, onSelect }) {
  const events = progress?.stages ?? {};
  const live = progress?.mode === 'live';

  return <div className="timeline">
    {live && <div className="timeline-summary">
      <span>Server elapsed</span><strong className="numeric">{duration(progress.elapsedMs)}</strong>
    </div>}
    <ol className="trace-stages timing-stages" aria-label="Image processing stages">
      {stages.map(({ id, label, icon: Icon }) => {
        const event = events[id];
        const status = interrupted && event?.status === 'running' ? 'interrupted' : event?.status ?? (live ? 'pending' : 'untracked');
        const caption = status === 'running' ? 'Running · ' + duration(progress.elapsedMs - event.elapsed_ms) : status === 'pending' ? 'Pending' :
          status === 'interrupted' ? 'Interrupted' : status === 'failed' ? 'Failed · ' + duration(event.duration_ms) :
            status === 'complete' ? duration(event.duration_ms) : '—';
        const captionId = details + '-' + id;
        return <li key={id}>
          <button type="button" aria-label={label} aria-describedby={captionId} data-status={status}
            aria-current={id === selected ? 'step' : undefined} aria-controls={details} onClick={() => onSelect(id)}>
            <Icon size={16} aria-hidden="true" /><span>{label}<small className="numeric" id={captionId}>{caption}</small></span>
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
    ['Visual encoder', detail.visual_encoder_ms == null ? null : duration(detail.visual_encoder_ms)],
    ['Metadata encoder', detail.metadata_encoder_ms == null ? null : duration(detail.metadata_encoder_ms)],
    ['Fusion head', detail.fusion_head_ms == null ? null : duration(detail.fusion_head_ms)],
    ['Class scores', detail.classes],
    ['Activation map', detail.map_shape?.join(' × ')],
    ['Ranked candidates', detail.candidates],
  ].filter(([, value]) => value != null);
  return <dl className="trace-ranges stage-facts">
    {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}
