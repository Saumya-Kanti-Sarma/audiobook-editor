import React from "react";
import { Theme } from "../../types";
import "./ThemeSelector.css";

interface Props {
  theme: Theme;
  onChange: (theme: Theme) => void;
}

const FONT_OPTIONS = [
  "Georgia, serif",
  "Arial, sans-serif",
  "'Courier New', monospace",
  "'Times New Roman', serif",
  "Verdana, sans-serif",
];

export const ThemeSelector: React.FC<Props> = ({ theme, onChange }) => {
  const update = (partial: Partial<Theme>) => onChange({ ...theme, ...partial });

  // input[type=color] only accepts 6-digit hex — strip alpha if present
  const hex6 = (color: string) => (color || "#000000").slice(0, 7);

  return (
    <div className="theme-selector">
      <h3>Theme</h3>

      <div className="theme-row">
        <label>Background</label>
        <input type="color" value={hex6(theme.background)} onChange={(e) => update({ background: e.target.value })} />
      </div>

      <div className="theme-row">
        <label>Current Word</label>
        <input type="color" value={hex6(theme.currentColor)} onChange={(e) => update({ currentColor: e.target.value })} />
      </div>

      <div className="theme-row">
        <label>Past Words</label>
        <input type="color" value={hex6(theme.pastColor)} onChange={(e) => update({ pastColor: e.target.value })} />
      </div>

      <div className="theme-row">
        <label>Future Words</label>
        <input type="color" value={hex6(theme.futureColor)} onChange={(e) => update({ futureColor: e.target.value })} />
      </div>

      <div className="theme-row">
        <label>Font</label>
        <select value={theme.fontFamily} onChange={(e) => update({ fontFamily: e.target.value })}>
          {FONT_OPTIONS.map((f) => (
            <option key={f} value={f} style={{ fontFamily: f }}>
              {f.split(",")[0]}
            </option>
          ))}
        </select>
      </div>

      <div className="theme-row">
        <label>Font Size ({theme.fontSize}px)</label>
        <input
          type="range"
          min={24}
          max={96}
          value={theme.fontSize}
          onChange={(e) => update({ fontSize: Number(e.target.value) })}
        />
      </div>
    </div>
  );
};
