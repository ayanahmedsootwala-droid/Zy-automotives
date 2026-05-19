import React, { useState } from 'react';
import { Sparkles, Loader2, Copy, Check, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface VehicleSpec {
  make?: string;
  model?: string;
  year?: number | string;
  mileage?: number | string;
  price?: number | string;
  condition?: string;
  fuel_type?: string;
  transmission?: string;
  body_type?: string;
  engine_size?: string;
  color?: string;
  registration_city?: string;
  features?: string[];
}

interface Props {
  spec: VehicleSpec;
  onInsert?: (text: string) => void;
  className?: string;
}

type Tone = 'luxury' | 'professional' | 'casual';

const MAX_RETRIES = 2;

export default function AIDescriptionGenerator({ spec, onInsert, className }: Props) {
  const [tone, setTone] = useState<Tone>('professional');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const invokeGenerate = async (retryCount: number): Promise<string | null> => {
    const { data, error } = await supabase.functions.invoke('ai-vehicle-description', {
      body: { ...spec, tone },
    });
    if (error) {
      const msg = await error?.context?.text?.().catch(() => null);
      if (retryCount < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, 800 * (retryCount + 1)));
        return invokeGenerate(retryCount + 1);
      }
      throw new Error(msg || 'AI generation failed after multiple attempts.');
    }
    if (!data?.description) throw new Error('No description returned.');
    return data.description as string;
  };

  const handleGenerate = async () => {
    if (!spec.make || !spec.model || !spec.year) {
      toast.error('Make, model and year are required before generating a description.');
      return;
    }
    setLoading(true);
    setError('');
    setResult('');
    setAttempt(a => a + 1);
    try {
      const desc = await invokeGenerate(0);
      if (desc) setResult(desc);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected error. Please try again.';
      setError(msg);
      toast.error(msg);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    toast.success('Description copied to clipboard.');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInsert = () => {
    if (onInsert && result) {
      onInsert(result);
      toast.success('Description inserted into the form.');
    }
  };

  const charCount = result.length;
  const wordCount = result.trim() ? result.trim().split(/\s+/).length : 0;

  return (
    <div className={cn('rounded-xl border border-border bg-card p-4 space-y-4', className)}>
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
        </div>
        <div>
          <p className="text-sm font-semibold">AI Description Generator</p>
          <p className="text-xs text-muted-foreground">Powered by Gemini 2.5 Flash</p>
        </div>
      </div>

      {/* Tone selector */}
      <div className="space-y-1.5">
        <Label className="text-xs font-normal text-muted-foreground">Writing Tone</Label>
        <Select value={tone} onValueChange={v => setTone(v as Tone)}>
          <SelectTrigger className="h-9 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="luxury">Luxury — Aspirational & premium</SelectItem>
            <SelectItem value="professional">Professional — Clear & trustworthy</SelectItem>
            <SelectItem value="casual">Casual — Friendly & approachable</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Spec preview */}
      <div className="rounded-lg bg-muted/50 border border-border px-3 py-2.5 text-xs text-muted-foreground space-y-0.5">
        <p className="font-medium text-foreground mb-1">Using these specs:</p>
        {spec.make && <p>Make: <span className="text-foreground">{spec.make}</span></p>}
        {spec.model && <p>Model: <span className="text-foreground">{spec.model}</span></p>}
        {spec.year && <p>Year: <span className="text-foreground">{spec.year}</span></p>}
        {spec.mileage && <p>Mileage: <span className="text-foreground">{Number(spec.mileage).toLocaleString()} km</span></p>}
        {spec.condition && <p>Condition: <span className="text-foreground capitalize">{spec.condition}</span></p>}
        {spec.fuel_type && <p>Fuel: <span className="text-foreground capitalize">{spec.fuel_type}</span></p>}
        {spec.transmission && <p>Transmission: <span className="text-foreground capitalize">{spec.transmission}</span></p>}
      </div>

      {/* Error state */}
      {error && !loading && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="text-pretty">{error}</span>
        </div>
      )}

      {/* Generate button */}
      <Button
        onClick={handleGenerate}
        disabled={loading || !spec.make || !spec.model || !spec.year}
        className="w-full gap-2 h-10"
      >
        {loading ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</>
        ) : result ? (
          <><RefreshCw className="w-4 h-4" /> Regenerate</>
        ) : (
          <><Sparkles className="w-4 h-4" /> Generate Description</>
        )}
      </Button>

      {/* Result */}
      {result && (
        <div className="space-y-2">
          <Textarea
            key={attempt}
            value={result}
            onChange={e => setResult(e.target.value)}
            rows={7}
            className="resize-y text-sm leading-relaxed"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {wordCount} words · {charCount} chars
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5 h-8">
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              {onInsert && (
                <Button size="sm" onClick={handleInsert} className="gap-1.5 h-8">
                  <Sparkles className="w-3.5 h-3.5" />
                  Use in Form
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
