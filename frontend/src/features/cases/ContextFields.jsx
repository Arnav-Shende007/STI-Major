
import { CheckboxField, SelectField } from '../../components/Primitives.jsx';
import { SITES, YEARS } from '../../lib/clinical.js';

export function ContextFields({ context, onChange }) {
  return <>
    <SelectField label="Anatomical site" value={context.site} onChange={(event) => onChange({ site: event.target.value })}>
      {SITES.map((site) => <option key={site}>{site}</option>)}
    </SelectField>
    <div className="grid-two context-columns">
      <SelectField label="Recorded gender" value={context.gender} onChange={(event) => onChange({ gender: event.target.value })}>
        {['Unknown', 'Female', 'Male'].map((gender) => <option key={gender}>{gender}</option>)}
      </SelectField>
      <SelectField label="Surveillance year" value={context.year} onChange={(event) => onChange({ year: Number(event.target.value) })}>
        {YEARS.map((year) => <option key={year}>{year}</option>)}
      </SelectField>
    </div>
    <fieldset className="context-flags"><legend>Research scenario flags</legend>
      <CheckboxField checked={context.allergy} onChange={(event) => onChange({ allergy: event.target.checked })}>Penicillin allergy</CheckboxField>
      <CheckboxField checked={context.pregnancy} onChange={(event) => onChange({ pregnancy: event.target.checked })}>Pregnancy</CheckboxField>
    </fieldset>
  </>;
}
