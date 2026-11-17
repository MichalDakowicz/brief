export function ProjectSvgMode({ monochrome, change }: { monochrome: boolean; change: (value: boolean) => void }) {
  return <div>
    <span className="field-label">SVG colours</span>
    <div className="segments" aria-label="SVG colours">
      <button type="button" className={monochrome ? '' : 'active'} aria-pressed={!monochrome} onClick={() => change(false)}>original colours</button>
      <button type="button" className={monochrome ? 'active' : ''} aria-pressed={monochrome} onClick={() => change(true)}>monochrome</button>
    </div>
    <span className="field-label">for older monochrome uploads, add the original SVG again</span>
  </div>;
}
