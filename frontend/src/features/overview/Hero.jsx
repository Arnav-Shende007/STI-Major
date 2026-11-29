
import { GitFork, ScanLine } from 'lucide-react';

export function Hero() {
  return <section className="hero" aria-labelledby="hero-title">
    <div className="hero-copy">
      <p className="eyebrow"><span /> Clinical decision support research</p>
      <h1 id="hero-title">Sexual health,<br /><em>through evidence.</em></h1>
      <p>Explore how clinical images, case context and resistance data come together in an explainable research model.</p>
      <div className="hero-actions">
        <a className="button hero-primary" href="#cases"><ScanLine size={17} aria-hidden="true" /> Open case workbench</a>
        <a className="button hero-secondary" href="#pipeline"><GitFork size={17} aria-hidden="true" /> Explore data pipeline</a>
      </div>
    </div>
  </section>;
}
