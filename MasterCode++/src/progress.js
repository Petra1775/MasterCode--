import { getSupabase } from './supabase.js';

const LOCAL_KEY = 'codemaster-plus-plus-progress-v1';
let saveQueue = Promise.resolve();
export const freshProgress = () => ({
    coins: 0, xp: 0, level: 1, completed: [], inventory: [],
    quizScores: [], codingSubmissions: [], kijang: false, gameComplete: false
});

export async function loadProgress() {
    const client = await getSupabase();
    if (client) {
        const { data: { user } } = await client.auth.getUser();
        if (user) {
            const { data, error } = await client.from('game_progress').select('progress').eq('user_id', user.id).maybeSingle();
            if (error) console.warn('Could not load cloud progress:', error.message);
            if (data?.progress) return { ...freshProgress(), ...data.progress };
        }
    }
    // Only return persisted fields. The game merges these over defaults so empty
    // defaults cannot override an older local save stored under the legacy game key.
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}'); }
    catch { return {}; }
}

export async function saveProgress(progress) {
    // Snapshot immediately so a later game-state change cannot alter a queued save.
    const snapshot = JSON.parse(JSON.stringify(progress));
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot)); }
    catch (error) { console.warn('Could not save progress on this device:', error); }

    const write = async () => {
        const client = await getSupabase();
        if (!client) return { savedLocally: true };
        const { data: { user } } = await client.auth.getUser();
        if (!user) return { savedLocally: true };
        const { error } = await client.from('game_progress').upsert({
            user_id: user.id,
            progress: snapshot,
            updated_at: new Date().toISOString()
        });
        if (error) console.warn('Cloud save failed; this device copy is safe:', error.message);
        return { savedLocally: true, savedToCloud: !error };
    };

    // Keep save requests in order so a delayed older write cannot replace newer progress.
    const result = saveQueue.then(write, write);
    saveQueue = result.catch((error) => console.warn('Progress sync failed:', error));
    return result;
}

export async function signIn(email, password) {
    const client = await getSupabase();
    if (!client) throw new Error('Add your Supabase URL and anon key in src/supabase.js first.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.user;
}

export async function signUp(email, password, fullName) {
    const client = await getSupabase();
    if (!client) throw new Error('Add your Supabase URL and anon key in src/supabase.js first.');
    const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    if (error) throw error;
    return data.user;
}

export async function signOut() {
    const client = await getSupabase();
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) throw error;
}

export async function updateAccount(attributes) {
    const client = await getSupabase();
    if (!client) throw new Error('Sign in to update account details.');
    const { data, error } = await client.auth.updateUser(attributes);
    if (error) throw error;
    return data.user;
}

export async function currentUser() {
    const client = await getSupabase();
    if (!client) return null;
    const { data } = await client.auth.getUser();
    return data.user || null;
}

