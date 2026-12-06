import { useLayoutEffect, useState } from 'react';
import { Palette } from 'lucide-react';

const themes = [
  ['Ajrak', '#57202d', '#973c44', 'DM Serif Text', 'Georgia', 'Pakistani'],
  ['Multani Blue', '#143655', '#24638a', 'Bricolage Grotesque', 'Trebuchet MS', 'Pakistani'],
  ['Hunza Pine', '#153e36', '#27654b', 'Spectral', 'Georgia', 'Pakistani'],
  ['Lahori Gulab', '#542242', '#923665', 'Lora', 'Palatino', 'Pakistani'],
  ['Thar Mitti', '#50341f', '#875422', 'PT Serif', 'Georgia', 'Pakistani'],
  ['Karachi Coast', '#103d49', '#146777', 'DM Sans', 'Arial', 'Pakistani'],
  ["Peshawari Chai","#513722","#875732","Lora","Georgia","Pakistani"],
  ["Swat Emerald","#15433b","#18715b","DM Sans","Arial","Pakistani"],
  ["Sindhi Indigo","#252653","#5147a1","Spectral","Georgia","Pakistani"],
  ["Kashmiri Chai","#613349","#925371","Bricolage Grotesque","Arial","Pakistani"],
  ["Shalimar Garden","#304822","#4c7039","PT Serif","Georgia","Pakistani"],
  ["Makran Sand","#493426","#84502c","DM Serif Text","Georgia","Pakistani"],
  ["Porcelain","#354356","#526781","Lora","Georgia","Light"],
  ["Lavender","#45305d","#755097","DM Sans","Arial","Light"],
  ["Citrus","#504718","#746521","Spectral","Georgia","Light"],
  ["Peach","#613426","#a04e39","Bricolage Grotesque","Arial","Light"],
  ["Mint","#204951","#267375","PT Serif","Georgia","Light"],
  ["Rosewater","#642a40","#a44061","DM Serif Text","Georgia","Light"],
  ["Cornflower","#253f66","#436dab","Lora","Georgia","Light"],
  ["Olive","#394026","#626a3c","DM Sans","Arial","Light"],
  ["Coral","#5f312e","#a24b48","Spectral","Georgia","Light"],
  ["Orchid","#4b2959","#854b90","Bricolage Grotesque","Arial","Light"],
  ["Clay","#543d36","#876052","PT Serif","Georgia","Light"],
  ["Glacier","#25475a","#39718b","DM Serif Text","Georgia","Light"],
  ["Midnight","#121b37","#394d92","Lora","Georgia","Night"],
  ["Aubergine","#281329","#794575","DM Sans","Arial","Night"],
  ["Obsidian","#191c22","#525a68","Spectral","Georgia","Night"],
  ["Moonlit Sea","#0c2935","#25637a","Bricolage Grotesque","Arial","Night"],
  ["Forest Night","#102a20","#36684c","PT Serif","Georgia","Night"],
  ["Ember","#322019","#965132","DM Serif Text","Georgia","Night"],
  ["Neon Iris","#231536","#7846a3","Lora","Georgia","Night"],
  ["Black Cherry","#311526","#943e62","DM Sans","Arial","Night"],
  ["Deep Space","#131d37","#4259a1","Spectral","Georgia","Night"],
  ["Monsoon","#16262d","#446673","Bricolage Grotesque","Arial","Night"],
  ["Coffeehouse","#271d19","#785640","PT Serif","Georgia","Night"],
  ["Northern Lights","#142d30","#2a6c66","DM Serif Text","Georgia","Night"],
];
const storageKey = 'sahulat-theme';

export default function ThemePicker() {
  const [name, setName] = useState(() => {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  });
  const [label, ink, accent, font, fallback, group] = themes.find(([id]) => id === name) || themes[0];
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = label;
    root.dataset.palette = group === 'Night' ? 'night' : 'light';
    root.style.setProperty('--desi-ink', ink);
    root.style.setProperty('--desi-accent', accent);
    root.style.setProperty('--desi-font', `"${font}", "${fallback}", "Noto Sans Arabic", sans-serif`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ink);
  }, [label, ink, accent, font, fallback, group]);

  return (
    <div className="theme-strip">
      <details className="theme-picker" onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary').focus();
        }
      }}>
        <summary><Palette size={16} aria-hidden="true" /> Themes · {label}</summary>
        <div className="theme-gallery">
          {['Pakistani', 'Light', 'Night'].map((family) => (
            <fieldset key={family}>
              <legend>{family}</legend>
              <div className="theme-options">
                {themes.filter((theme) => theme[5] === family).map(([id, base, accentColor]) => (
                  <button key={id} type="button" aria-pressed={id === label} onClick={(event) => {
                    const picker = event.currentTarget.closest('details');
                    setName(id);
                    try { localStorage.setItem(storageKey, id); } catch { /* Session only. */ }
                    picker.open = false;
                    picker.querySelector('summary').focus();
                  }}>
                    <span aria-hidden="true" style={{ background: base, borderColor: accentColor }} />
                    {id}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </details>
    </div>
  );
}
