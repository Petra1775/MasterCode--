import { getSupabase, getSupabaseLoadError } from './supabase.js';
import { normalizeInventory } from './items.js';

const LOCAL_KEY_PREFIX = 'codemaster-plus-plus-progress-v1:';
let saveQueue = Promise.resolve();
// Shared starting profile for the lightweight account page and Phaser scene.
export const freshProgress = () => ({
    username: 'Adventurer', email: '', coins: 0, xp: 0, hearts: 3, level: 1,
    completed: [], lifetimeCompleted: [], inventory: ['Serunai'], badges: [],
    quizScores: [], codingSubmissions: [], metRajaAbdullah: false,
    kijang: false, kijangGiven: false, bungaGiven: false, ticketPurchased: false,
    muted: false, q17: 0, q21: 0, qf: 0, gameComplete: false,
    quizAttempt: null, codingRun: null, startedAt: null, completedAt: null, codingStep: 0
});

function accountStorageKey(userId) {
    return `${LOCAL_KEY_PREFIX}${userId}`;
}

function readAccountCopy(userId) {
    try { return JSON.parse(localStorage.getItem(accountStorageKey(userId)) || 'null'); }
    catch { return null; }
}

function newerCopy(localCopy, cloudCopy) {
    if (!localCopy) return cloudCopy || {};
    if (!cloudCopy) return localCopy;
    const localTime = Date.parse(localCopy._savedAt || '') || 0;
    const cloudTime = Date.parse(cloudCopy._savedAt || '') || 0;
    return localTime > cloudTime ? localCopy : cloudCopy;
}

export async function loadProgress() {
    const client = await getSupabase();
    if (!client) return {};
    const { data: { session } } = await client.auth.getSession();
    const user = session?.user;
    if (!user) return {};

    const localCopy = readAccountCopy(user.id);
    let cloudCopy = null;
    const { data, error } = await client.from('game_progress').select('progress').eq('user_id', user.id).maybeSingle();
    if (error) console.warn('Could not load cloud progress:', error.message);
    if (data?.progress) cloudCopy = data.progress;
    const progress = { ...freshProgress(), ...newerCopy(localCopy, cloudCopy) };
    normalizeInventory(progress);
    return progress;
}

export async function saveProgress(progress, { syncCloud = true } = {}) {
    normalizeInventory(progress);
    const client = await getSupabase();
    if (!client) return { saved: false, authenticated: false };
    const { data: { session } } = await client.auth.getSession();
    const user = session?.user;
    if (!user) return { saved: false, authenticated: false };

    const snapshot = { ...JSON.parse(JSON.stringify(progress)), _savedAt: new Date().toISOString() };
    try { localStorage.setItem(accountStorageKey(user.id), JSON.stringify(snapshot)); }
    catch (error) { console.warn('Could not save the account backup on this device:', error); }
    if (!syncCloud) return { savedLocally: true, savedToCloud: false };

    const write = async () => {
        const { error } = await client.from('game_progress').upsert({
            user_id: user.id,
            progress: snapshot,
            updated_at: snapshot._savedAt
        });
        if (error) {
            console.warn('Cloud save failed; this account’s device copy is safe:', error.message);
            return { savedLocally: true, savedToCloud: false };
        }
        return { savedLocally: true, savedToCloud: true };
    };

    const result = saveQueue.then(write, write);
    saveQueue = result.catch((error) => console.warn('Progress sync failed:', error));
    return result;
}

export async function signIn(email, password) {
    const client = await getSupabase();
    if (!client) throw new Error(getSupabaseLoadError()
        ? 'Could not load the Supabase login library. Check your internet connection or try another network, then reload the game.'
        : 'Supabase URL or publishable key is missing in src/supabase.js.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.user;
}

export async function signUp(email, password, fullName) {
    const client = await getSupabase();
    if (!client) throw new Error(getSupabaseLoadError()
        ? 'Could not load the Supabase signup library. Check your internet connection or try another network, then reload the game.'
        : 'Supabase URL or publishable key is missing in src/supabase.js.');
    const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    if (error) throw error;
    return data.user;
}

export async function resetPassword(email) {
    const client = await getSupabase();
    if (!client) return false;
    const { error } = await client.auth.resetPasswordForEmail(email);
    if (error) throw error;
    return true;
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
    const { data: { session } } = await client.auth.getSession();
    return session?.user || null;
}
