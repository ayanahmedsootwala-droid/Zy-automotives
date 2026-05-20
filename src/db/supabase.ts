
            import { createClient } from "@supabase/supabase-js";

            const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
            const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

            if (!supabaseUrl || !supabaseAnonKey) {
              console.error('Missing required Supabase environment variables:', {
                hasUrl: !!supabaseUrl,
                hasKey: !!supabaseAnonKey,
              });
              throw new Error('Supabase configuration is missing. Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.');
            }

            export const supabase = createClient(supabaseUrl, supabaseAnonKey);
            