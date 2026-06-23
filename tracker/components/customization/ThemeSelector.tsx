"use client";

import {
  borderRadiusSizes,
  cardStyles,
  gradientThemes,
  themeColors
} from "@/lib/customization/default-customization";
import type { DashboardCustomization } from "@/lib/customization/customization-types";

type ThemeSelectorProps = {
  customization: DashboardCustomization;
  onChange: (customization: DashboardCustomization) => void;
  simpleMode?: boolean;
};

export function ThemeSelector({
  customization,
  onChange,
  simpleMode = false
}: ThemeSelectorProps) {
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
          Theme color
        </span>
        <select
          value={customization.themeColor}
          onChange={(event) =>
            onChange({ ...customization, themeColor: event.target.value as DashboardCustomization["themeColor"] })
          }
          className="h-10 w-full rounded-lg border border-white/10 bg-[#121829] px-3 text-sm text-white"
        >
          {themeColors.map((theme) => (
            <option key={theme} value={theme}>
              {theme}
            </option>
          ))}
        </select>
      </label>

      {!simpleMode ? (
        <>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Gradient theme
            </span>
            <select
              value={customization.gradientTheme}
              onChange={(event) =>
                onChange({
                  ...customization,
                  gradientTheme: event.target.value as DashboardCustomization["gradientTheme"]
                })
              }
              className="h-10 w-full rounded-lg border border-white/10 bg-[#121829] px-3 text-sm text-white"
            >
              {gradientThemes.map((theme) => (
                <option key={theme} value={theme}>
                  {theme}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                Card style
              </span>
              <select
                value={customization.cardStyle}
                onChange={(event) =>
                  onChange({
                    ...customization,
                    cardStyle: event.target.value as DashboardCustomization["cardStyle"]
                  })
                }
                className="h-10 w-full rounded-lg border border-white/10 bg-[#121829] px-3 text-sm text-white"
              >
                {cardStyles.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                Radius
              </span>
              <select
                value={customization.borderRadius}
                onChange={(event) =>
                  onChange({
                    ...customization,
                    borderRadius: event.target.value as DashboardCustomization["borderRadius"]
                  })
                }
                className="h-10 w-full rounded-lg border border-white/10 bg-[#121829] px-3 text-sm text-white"
              >
                {borderRadiusSizes.map((radius) => (
                  <option key={radius} value={radius}>
                    {radius}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm font-semibold text-slate-200">
          Compact mode
          <input
            type="checkbox"
            checked={customization.compactMode}
            onChange={(event) =>
              onChange({ ...customization, compactMode: event.target.checked })
            }
          />
        </label>
        {!simpleMode ? (
          <label className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm font-semibold text-slate-200">
            Animations
            <input
              type="checkbox"
              checked={customization.showAnimations}
              onChange={(event) =>
                onChange({ ...customization, showAnimations: event.target.checked })
              }
            />
          </label>
        ) : null}
      </div>
    </div>
  );
}
