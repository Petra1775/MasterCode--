import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
export { SUPABASE_URL, SUPABASE_ANON_KEY };

let clientPromise;
let clientLoadError = null;

export function getSupabaseLoadError() {
    return clientLoadError;
}

export function getSupabase() {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return Promise.resolve(null);
    if (!clientPromise) {
        clientPromise = (async () => {
            // Try the primary ESM CDN, then jsDelivr in case the network blocks esm.sh.
            const sources = [
                'https://esm.sh/@supabase/supabase-js@2',
                'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
            ];
            for (const source of sources) {
                try {
                    const { createClient } = await import(source);
                    clientLoadError = null;
                    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } });
                } catch (error) {
                    clientLoadError = error;
                    console.warn(`Could not load Supabase SDK from ${source}.`, error);
                }
            }
            console.warn('Supabase SDK could not be loaded; account features are temporarily unavailable.', clientLoadError);
            return null;
        })();
    }
    return clientPromise;
}
