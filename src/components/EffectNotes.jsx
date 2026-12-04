/**
 * Lists item/ability effects: `applied` ones (already in the numbers shown) and conditional `notes`
 * (battle-dependent, not applied). Renders nothing when there are none.
 */
export default function EffectNotes({ applied = [], notes = [], className = '' }) {
  if (!applied.length && !notes.length) return null;
  return (
    <ul className={`space-y-0.5 text-[10px] leading-snug ${className}`}>
      {applied.map(({ source, text }) => (
        <li key={`a-${source}-${text}`} className="text-amber-300">
          <span className="font-semibold">{source}:</span> {text}
        </li>
      ))}
      {notes.map(({ source, text }) => (
        <li key={`n-${source}-${text}`} className="text-gray-500">
          <span className="font-semibold text-gray-400">{source}:</span> {text} <span className="italic">(not applied)</span>
        </li>
      ))}
    </ul>
  );
}
