/**
 * useSourceZip
 *
 * Downloads xyz-automobiles-v54.zip via the Supabase `generate-source-zip`
 * edge function (live DB exports + source manifest) and triggers a browser
 * save-file dialog.
 *
 * Used by Admin → GitHub → "Package Source ZIP" card.
 * The footer uses a direct <a href="/source.zip"> instead (static file).
 */
import { useState } from 'react';
import { supabase } from '@/db/supabase';

export interface UseSourceZipReturn {
  downloading: boolean;
  progress: string;
  download: () => Promise<void>;
}

export function useSourceZip(): UseSourceZipReturn {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState('');

  const download = async () => {
    if (downloading) return;
    setDownloading(true);
    setProgress('Collecting live data…');

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const baseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
      const functionUrl = `${baseUrl}/functions/v1/generate-source-zip`;

      const res = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${token ?? anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        throw new Error(`Server ${res.status}: ${errText}`);
      }

      setProgress('Building ZIP…');
      const blob = await res.blob();

      if (blob.size < 200) {
        throw new Error('Response too small — ZIP build may have failed');
      }

      const disposition = res.headers.get('content-disposition') ?? '';
      const match = disposition.match(/filename="?([^";\s]+)"?/);
      const filename = match?.[1] ?? `xyz-automobiles-v54-${new Date().toISOString().slice(0, 10)}.zip`;

      setProgress('Downloading…');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);

      setProgress('Done!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[useSourceZip]', msg);
      setProgress(`Error: ${msg}`);
      throw err;
    } finally {
      setDownloading(false);
      setTimeout(() => setProgress(''), 4000);
    }
  };

  return { downloading, progress, download };
}
