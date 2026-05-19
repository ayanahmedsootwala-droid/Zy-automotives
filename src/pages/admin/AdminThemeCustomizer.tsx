import React, { useEffect, useState } from 'react';
import { Palette, Save, RotateCcw, Eye, Monitor, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { useThemeConfig, applyTheme, type ThemeConfig } from '@/contexts/ThemeContext';

const DEFAULTS: ThemeConfig = {
  primary_color: '#111827',
  secondary_color: '#374151',
  accent_color: '#1d4ed8',
  font_family: 'Inter',
  border_radius: '8',
  button_shape: 'rounded',
  default_mode: 'light',
};

const FONT_OPTIONS = ['Inter', 'Montserrat', 'Roboto', 'Poppins', 'Nunito', 'Playfair Display', 'DM Sans', 'Outfit'];
const RADIUS_OPTIONS = [
  { value: '0',    label: 'None — sharp edges' },
  { value: '4',    label: 'Small — subtle rounding' },
  { value: '8',    label: 'Medium — balanced (default)' },
  { value: '12',   label: 'Large — soft corners' },
  { value: '16',   label: 'Extra Large — prominent' },
  { value: '9999', label: 'Full — pill shape' },
];
const SHAPE_OPTIONS = [
  { value: 'rounded', label: 'Rounded' },
  { value: 'sharp',   label: 'Sharp' },
  { value: 'pill',    label: 'Pill' },
];
const MODE_OPTIONS = [
  { value: 'light',  label: 'Light', icon: Sun },
  { value: 'dark',   label: 'Dark',  icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export default function AdminThemeCustomizer() {
  const { applyAndSave } = useThemeConfig();
  const [settings, setSettings] = useState<ThemeConfig>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const keys = [
        'theme_primary_color', 'theme_secondary_color', 'theme_accent_color',
        'theme_font_family', 'theme_border_radius', 'theme_button_shape', 'theme_default_mode',
      ];
      const { data } = await supabase.from('site_settings').select('key,value').in('key', keys);
      if (data) {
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
        setSettings(cfg);
      }
      setLoading(false);
    };
    load();
  }, []);

  // Live preview: apply to page whenever settings change
  useEffect(() => {
    if (!loading) applyTheme(settings);
  }, [settings, loading]);

  const set = <K extends keyof ThemeConfig>(key: K, value: ThemeConfig[K]) =>
    setSettings(s => ({ ...s, [key]: value }));

  const save = async () => {
    setSaving(true);
    const upserts = [
      { key: 'theme_primary_color',   value: JSON.stringify(settings.primary_color) },
      { key: 'theme_secondary_color', value: JSON.stringify(settings.secondary_color) },
      { key: 'theme_accent_color',    value: JSON.stringify(settings.accent_color) },
      { key: 'theme_font_family',     value: JSON.stringify(settings.font_family) },
      { key: 'theme_border_radius',   value: JSON.stringify(settings.border_radius) },
      { key: 'theme_button_shape',    value: JSON.stringify(settings.button_shape) },
      { key: 'theme_default_mode',    value: JSON.stringify(settings.default_mode) },
    ].map(r => ({ ...r, updated_at: new Date().toISOString() }));
    const { error } = await supabase.from('site_settings').upsert(upserts, { onConflict: 'key' });
    setSaving(false);
    if (error) { toast.error('Failed to save theme'); return; }
    applyAndSave(settings);
    toast.success('Theme saved and applied globally');
  };

  const reset = () => {
    setSettings(DEFAULTS);
    toast.success('Reset to defaults (not saved yet)');
  };

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );

  const rPx = Number(settings.border_radius) || 8;

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Theme Customizer</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Changes apply live as you edit. Save to persist across sessions.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={reset}>
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reset
          </Button>
          <Button size="sm" onClick={save} disabled={saving}>
            <Save className="w-3.5 h-3.5 mr-1.5" />
            {saving ? 'Saving…' : 'Save Theme'}
          </Button>
        </div>
      </div>

      {/* Colors */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Palette className="w-4 h-4" /> Brand Colors
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {([
              { key: 'primary_color',   label: 'Primary',   hint: 'Main buttons, links, highlights' },
              { key: 'secondary_color', label: 'Secondary', hint: 'Subtext, borders, muted tones' },
              { key: 'accent_color',    label: 'Accent',    hint: 'Badges, active states, focus rings' },
            ] as { key: keyof ThemeConfig; label: string; hint: string }[]).map(({ key, label, hint }) => (
              <div key={key} className="space-y-1.5">
                <Label className="text-xs font-medium">{label}</Label>
                <p className="text-[11px] text-muted-foreground">{hint}</p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-9 h-9 rounded-lg border border-border overflow-hidden shrink-0 shadow-sm">
                    <input
                      type="color"
                      value={settings[key] as string}
                      onChange={e => set(key, e.target.value)}
                      className="w-12 h-12 -m-1.5 cursor-pointer border-none bg-transparent"
                    />
                  </div>
                  <Input
                    value={settings[key] as string}
                    onChange={e => set(key, e.target.value)}
                    className="font-mono text-xs flex-1 h-9"
                    placeholder="#111827"
                    maxLength={7}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Typography */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Typography</CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <Label className="text-xs font-medium">Font Family</Label>
            <p className="text-[11px] text-muted-foreground mb-1.5">Applied site-wide. Loaded from Google Fonts.</p>
            <Select value={settings.font_family} onValueChange={v => set('font_family', v)}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONT_OPTIONS.map(f => (
                  <SelectItem key={f} value={f}>
                    <span style={{ fontFamily: f }}>{f}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Shapes */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Shapes & Radius</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs font-medium">Border Radius</Label>
            <p className="text-[11px] text-muted-foreground mb-1.5">Applies to cards, inputs, and containers.</p>
            <Select value={settings.border_radius} onValueChange={v => set('border_radius', v)}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {RADIUS_OPTIONS.map(r => (
                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs font-medium">Button Shape</Label>
            <p className="text-[11px] text-muted-foreground mb-1.5">Controls button corner style.</p>
            <Select value={settings.button_shape} onValueChange={v => set('button_shape', v)}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {SHAPE_OPTIONS.map(s => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Default mode */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Color Mode</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2">
            {MODE_OPTIONS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => set('default_mode', value)}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border text-xs font-medium transition-colors ${
                  settings.default_mode === value
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Live preview */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Eye className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Live Preview</span>
          <span className="text-[11px] text-muted-foreground">(updates as you edit)</span>
        </div>
        <Card className="border-dashed">
          <CardContent className="pt-5 pb-5">
            <p
              className="text-xs text-muted-foreground mb-4"
              style={{ fontFamily: settings.font_family }}
            >
              Font: {settings.font_family} · Radius: {settings.border_radius}px · Mode: {settings.default_mode}
            </p>
            <div className="flex flex-wrap gap-3 items-center">
              {/* Primary button */}
              <button style={{
                background: settings.primary_color,
                borderRadius: `${Math.min(rPx, 16)}px`,
                color: '#fff',
                padding: '8px 20px',
                fontSize: 13,
                fontFamily: settings.font_family,
                fontWeight: 600,
                border: 'none',
                cursor: 'default',
              }}>
                Primary Action
              </button>
              {/* Outline button */}
              <button style={{
                background: 'transparent',
                border: `1.5px solid ${settings.secondary_color}`,
                borderRadius: `${Math.min(rPx, 16)}px`,
                color: settings.secondary_color,
                padding: '8px 20px',
                fontSize: 13,
                fontFamily: settings.font_family,
                fontWeight: 500,
                cursor: 'default',
              }}>
                Secondary
              </button>
              {/* Accent badge */}
              <span style={{
                background: settings.accent_color + '18',
                border: `1px solid ${settings.accent_color}40`,
                borderRadius: `${Math.min(rPx, 9999)}px`,
                color: settings.accent_color,
                padding: '4px 12px',
                fontSize: 12,
                fontFamily: settings.font_family,
                fontWeight: 600,
              }}>
                Accent Badge
              </span>
              {/* Text sample */}
              <span style={{ fontFamily: settings.font_family, fontSize: 14, fontWeight: 400, color: settings.secondary_color }}>
                Body text sample
              </span>
            </div>
            {/* Card preview */}
            <div
              className="mt-4 p-4 border border-border"
              style={{ borderRadius: `${Math.min(rPx, 16)}px` }}
            >
              <p style={{ fontFamily: settings.font_family, fontWeight: 600, fontSize: 14, color: settings.primary_color }}>
                Card Title
              </p>
              <p style={{ fontFamily: settings.font_family, fontSize: 12, color: settings.secondary_color, marginTop: 4 }}>
                Card body text — uses secondary color for supporting information and descriptions.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

