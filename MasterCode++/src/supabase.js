// Paste your Supabase project values here, or populate them in your hosting environment.
// Keep the anon key public; never put a service-role key in browser code.
export const SUPABASE_URL = 'https://bfebssonsrirjwyjjfcb.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_bjLoEPShOFEKLgT1Qmncuw_iLMrmU-6';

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
                    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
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
