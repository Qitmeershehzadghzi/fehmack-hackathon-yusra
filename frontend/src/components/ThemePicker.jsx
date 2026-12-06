import { useLayoutEffect, useState } from 'react';
import { Palette } from 'lucide-react';

const themes = [
  ['Ajrak', '#57202d', '#973c44', 'DM Serif Text', 'Georgia'],
  ['Multani Blue', '#143655', '#24638a', 'Bricolage Grotesque', 'Trebuchet MS'],
  ['Hunza Pine', '#153e36', '#27654b', 'Spectral', 'Georgia'],
  ['Lahori Gulab', '#542242', '#923665', 'Lora', 'Palatino'],
  ['Thar Mitti', '#50341f', '#875422', 'PT Serif', 'Georgia'],
  ['Karachi Coast', '#103d49', '#146777', 'DM Sans', 'Arial'],
];
const storageKey = 'sahulat-theme';

export default function ThemePicker() {
  const [name, setName] = useState(() => {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  });
  const [label, ink, accent, font, fallback] = themes.find(([id]) => id === name) || themes[0];
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = label;
    root.style.setProperty('--desi-ink', ink);
    root.style.setProperty('--desi-accent', accent);
    root.style.setProperty('--desi-font', `"${font}", "${fallback}", "Noto Sans Arabic", sans-serif`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ink);
  }, [label, ink, accent, font, fallback]);

  return (
    <div className="theme-strip">
      <label>
        <Palette size={16} aria-hidden="true" />
        <span>Theme / تھیم</span>
        <select value={label} onChange={(event) => {
          const choice = event.target.value;
          setName(choice);
          try { localStorage.setItem(storageKey, choice); } catch { /* Session-only selection. */ }
        }}>
          {themes.map(([id]) => <option key={id}>{id}</option>)}
        </select>
      </label>
    </div>
  );
}
