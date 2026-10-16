import { Monitor, Moon, Sun } from "lucide-react";
import { SettingsCard } from "../../components/SettingsCard";
import { usePreferences, type Density, type MotionSetting, type TextSize, type ThemeSetting } from "../../context/preferences";

function Choice<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: T;
  options: { value: T; label: string; icon?: React.ReactNode; hint?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="choice-group">
      <legend className="form-label">{legend}</legend>
      <div className="choice-options">
        {options.map((o) => (
          <label key={o.value} className={`choice${value === o.value ? " is-selected" : ""}`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.icon}
            <span>
              {o.label}
              {o.hint && <small>{o.hint}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Saved in this browser (SET-4); applies instantly. */
export function AppearanceSettings() {
  const prefs = usePreferences();
  return (
    <SettingsCard title="Appearance" description="Saved in this browser and applied straight away.">
      <Choice<ThemeSetting>
        legend="Theme"
        name="theme"
        value={prefs.theme}
        onChange={(theme) => prefs.update({ theme })}
        options={[
          { value: "light", label: "Light", icon: <Sun size={16} aria-hidden="true" /> },
          { value: "dark", label: "Dark", icon: <Moon size={16} aria-hidden="true" /> },
          { value: "system", label: "System", icon: <Monitor size={16} aria-hidden="true" />, hint: "Follows your device" },
        ]}
      />
      <Choice<Density>
        legend="Density"
        name="density"
        value={prefs.density}
        onChange={(density) => prefs.update({ density })}
        options={[
          { value: "comfortable", label: "Comfortable" },
          { value: "compact", label: "Compact", hint: "Fits more on screen" },
        ]}
      />
      <Choice<TextSize>
        legend="Text size"
        name="text-size"
        value={prefs.textSize}
        onChange={(textSize) => prefs.update({ textSize })}
        options={[
          { value: "small", label: "Small" },
          { value: "default", label: "Default" },
          { value: "large", label: "Large" },
        ]}
      />
      <Choice<MotionSetting>
        legend="Motion"
        name="motion"
        value={prefs.motion}
        onChange={(motion) => prefs.update({ motion })}
        options={[
          { value: "system", label: "Follow device setting" },
          { value: "reduce", label: "Reduce motion", hint: "Turns off animations" },
        ]}
      />
    </SettingsCard>
  );
}
