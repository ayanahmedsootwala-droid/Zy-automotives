import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
/**
 * ThemeContext — reads theme settings from site_settings and injects
 * CSS custom properties onto :root so colors, fonts, and radius apply live.
 */
import { supabase } from '@/db/supabase';

export interface ThemeConfig {
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  font_family: string;
  border_radius: string;   // numeric px value as string e.g. "8"
  button_shape: string;    // "rounded" | "sharp" | "pill"
  default_mode: string;    // "light" | "dark" | "system"
}

const DEFAULTS: ThemeConfig = {
  primary_color: '#111827',
  secondary_color: '#374151',
  accent_color: '#1d4ed8',
  font_family: 'Inter',
  border_radius: '8',
  button_shape: 'rounded',
  default_mode: 'light',
};

/** Convert a hex color to "H S% L%" for CSS hsl() */
function hexToHsl(hex: string): string | null {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/** Derive a foreground (text) color from a background hex */
function fgFor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '0 0% 100%';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Relative luminance
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.5 ? '0 0% 10%' : '0 0% 98%';
}

/** Load Google Font dynamically */
function loadGoogleFont(family: string) {
  const existing = document.querySelector(`link[data-gfont="${family}"]`);
  if (existing) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@300;400;500;600;700&display=swap`;
  link.setAttribute('data-gfont', family);
  document.head.appendChild(link);
}

/** Apply full ThemeConfig to :root CSS custom properties */
export function applyTheme(cfg: ThemeConfig) {
  const root = document.documentElement;

  // Primary colour + foreground
  const primaryHsl = hexToHsl(cfg.primary_color);
  if (primaryHsl) {
    root.style.setProperty('--primary', primaryHsl);
    root.style.setProperty('--primary-foreground', fgFor(cfg.primary_color));
    root.style.setProperty('--ring', primaryHsl);
  }

  // Secondary / muted
  const secondaryHsl = hexToHsl(cfg.secondary_color);
  if (secondaryHsl) {
    root.style.setProperty('--secondary', secondaryHsl);
    root.style.setProperty('--secondary-foreground', fgFor(cfg.secondary_color));
    root.style.setProperty('--muted-foreground', secondaryHsl);
  }

  // Accent
  const accentHsl = hexToHsl(cfg.accent_color);
  if (accentHsl) {
    root.style.setProperty('--accent', accentHsl);
    root.style.setProperty('--accent-foreground', fgFor(cfg.accent_color));
  }

  // Border radius
  const rPx = Number(cfg.border_radius) || 8;
  root.style.setProperty('--radius', `${rPx}px`);

  // Font family
  const fontFamily = cfg.font_family || 'Inter';
  loadGoogleFont(fontFamily);
  root.style.setProperty('--font-sans', `'${fontFamily}', ui-sans-serif, system-ui, sans-serif`);
  // Also set on body so components inherit immediately
  document.body.style.fontFamily = `var(--font-sans)`;

  // Button shape (via a data attr read in CSS)
  root.setAttribute('data-button-shape', cfg.button_shape);
}

// ─── Context ────────────────────────────────────────────────────────────────

interface ThemeContextType {
  themeConfig: ThemeConfig;
  applyAndSave: (cfg: ThemeConfig) => void;
  resetToDefaults: () => void;
}

const ThemeCtx = createContext<ThemeContextType>({
  themeConfig: DEFAULTS,
  applyAndSave: () => {},
  resetToDefaults: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(DEFAULTS);

  // On mount: load theme from DB and apply immediately
  useEffect(() => {
    const keys = [
      'theme_primary_color', 'theme_secondary_color', 'theme_accent_color',
      'theme_font_family', 'theme_border_radius', 'theme_button_shape', 'theme_default_mode',
    ];
    supabase
      .from('site_settings')
      .select('key,value')
      .in('key', keys)
      .then(({ data }) => {
        if (!data) return;
        const map: Record<string, string> = {};
        data.forEach((row: { key: string; value: unknown }) => {
          map[row.key] = typeof row.value === 'string' ? row.value : String(row.value ?? '');
        });
        const cfg: ThemeConfig = {
          primary_color:   map['theme_primary_color']   || DEFAULTS.primary_color,
          secondary_color: map['theme_secondary_color'] || DEFAULTS.secondary_color,
          accent_color:    map['theme_accent_color']    || DEFAULTS.accent_color,
          font_family:     map['theme_font_family']     || DEFAULTS.font_family,
          border_radius:   map['theme_border_radius']   || DEFAULTS.border_radius,
          button_shape:    map['theme_button_shape']    || DEFAULTS.button_shape,
          default_mode:    map['theme_default_mode']    || DEFAULTS.default_mode,
        };
        setThemeConfig(cfg);
        applyTheme(cfg);
      });
  }, []);

  const applyAndSave = (cfg: ThemeConfig) => {
    setThemeConfig(cfg);
    applyTheme(cfg);
  };

  const resetToDefaults = () => {
    setThemeConfig(DEFAULTS);
    applyTheme(DEFAULTS);
  };

  return (
    <ThemeCtx.Provider value={{ themeConfig, applyAndSave, resetToDefaults }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export function useThemeConfig() {
  return useContext(ThemeCtx);
}
