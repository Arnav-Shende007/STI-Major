
import { AlertCircle, ChevronDown, LoaderCircle } from 'lucide-react';

export function PageIntro({ label, title, description }) {
  return <header className="page-intro">
    <p className="eyebrow">{label}</p><h1>{title}</h1><p>{description}</p>
  </header>;
}

export function Panel({ title, description, action, className = '', children }) {
  return <section className={'panel ' + className}>
    {title && <header className="panel-heading">
      <div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}
    </header>}
    {children}
  </section>;
}

export function Feedback({ title, children, retry, loading = false }) {
  return <div className="feedback" role={retry ? 'alert' : 'status'}>
    {loading ? <LoaderCircle size={21} className="spinner" aria-hidden="true" /> : <AlertCircle size={21} aria-hidden="true" />}
    <div><strong>{title}</strong>{children && <p>{children}</p>}</div>
    {retry && <button type="button" className="button button-secondary" onClick={retry}>Retry</button>}
  </div>;
}

export function Resource({ state, name, children }) {
  if (state.status === 'loading') return <Feedback title={'Loading ' + name} loading />;
  if (state.status === 'error') return <Feedback title={'Could not load ' + name} retry={state.retry}>Check the API connection and try again.</Feedback>;
  return children(state.data);
}

export function SelectField({ label, children, ...props }) {
  return <label className="field">
    <span>{label}</span>
    <span className="select-wrap"><select {...props}>{children}</select><ChevronDown size={16} aria-hidden="true" /></span>
  </label>;
}

export function CheckboxField({ children, ...props }) {
  return <label className="check-field"><input type="checkbox" {...props} /><span>{children}</span></label>;
}

export function ResearchNote({ children = 'For research and education. Clinical decisions require professional evaluation.' }) {
  return <aside className="research-note"><AlertCircle size={18} aria-hidden="true" /><p>{children}</p></aside>;
}
