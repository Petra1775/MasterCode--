import { getSupabase, getSupabaseLoadError } from './supabase.js';
import { normalizeInventory } from './items.js';
import { normalizeBadges } from './badges.js';
import { migrateProgress } from './gamelogic.js';

const LOCAL_KEY_PREFIX = 'codemaster-plus-plus-progress-v1:';
let saveQueue = Promise.resolve();
export function authErrorMessage(error) {
    const detail = String(error?.message || '');
    if (!navigator.onLine || /failed to fetch|fetch failed|network|load failed|connection|timeout|offline/i.test(detail)) {
        return 'We could not reach the server. Please check your internet connection and try again.';
    }
    return detail || 'Account access failed. Please try again.';
}
// Shared starting profile for the lightweight account page and Phaser scene.
export const freshProgress = () => ({
    username: 'Adventurer', email: '', coins: 0, xp: 0, hearts: 3, level: 1,
    completed: [], lifetimeCompleted: [], inventory: ['Serunai'], badges: [],
    quizScores: [], codingSubmissions: [], metRajaAbdullah: false,
    kijang: false, kijangGifted: false, kijangGiven: false, melurGiven: false, bungaGiven: false, ticketPurchased: false,
    rajaGift: false, hintsBought: {}, hintsUsed: 0, miniBest: 0, miniRounds: 0,
    muted: false, q17: 0, q21: 0, qf: 0, gameComplete: false,
    quizAttempt: null, codingRun: null, startedAt: null, completedAt: null, codingStep: 0
});

// Add the new route keys while retaining every legacy completion for old saves.
export function migrateMissionKeys(progress) {
    if (!progress || typeof progress !== 'object') return progress;
    if (!Array.isArray(progress.completed)) progress.completed = [];
    if (!Array.isArray(progress.lifetimeCompleted)) progress.lifetimeCompleted = [];
    const completed = new Set([...progress.completed, ...progress.lifetimeCompleted]);
    const add = key => {
        if (!progress.completed.includes(key)) progress.completed.push(key);
        if (!progress.lifetimeCompleted.includes(key)) progress.lifetimeCompleted.push(key);
        completed.add(key);
    };
    const has = (...keys) => keys.some(key => completed.has(key));

    progress.kijang = !!(progress.kijang || has('kijang', 'tribute', 'kijangGiven', 'king', 'serunai', 'cucuk', 'rescue'));
    progress.kijangGifted = !!(progress.kijangGifted || progress.kijangGiven || has('tribute', 'kijangGiven', 'king', 'serunai', 'cucuk', 'rescue'));
    progress.kijangGiven = !!(progress.kijangGiven || progress.kijangGifted);
    if (progress.kijang) {
        progress.kijang = true;
        if (!Array.isArray(progress.inventory)) progress.inventory = [];
        if (!progress.inventory.includes('Kijang')) progress.inventory.push('Kijang');
    }
    progress.melurGiven = !!(progress.melurGiven || progress.bungaGiven || has('melurGiven', 'bungaGiven', 'rescue'));
    progress.bungaGiven = !!(progress.bungaGiven || progress.melurGiven);

    if (progress.ticketPurchased || has('ticket', 'ayutthaya', 'tribute', 'kijangGiven', 'king', 'serunai', 'cucuk', 'rescue')) add('ayutthaya');
    if (progress.kijang) add('kijang');
    if (progress.kijangGifted || has('tribute', 'kijangGiven', 'king', 'serunai', 'cucuk', 'rescue')) add('tribute');
    if (progress.melurGiven || has('melurGiven', 'bungaGiven', 'rescue')) add('melurGiven');
    return progress;
}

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
    const { data, error } = await client.from('game_progress').select('progress,updated_at').eq('user_id', user.id).maybeSingle();
    if (error) console.warn('Could not load cloud progress:', error.message);
    if (data?.progress) cloudCopy = { ...data.progress, _savedAt: data.progress._savedAt || data.updated_at || '' };
    const progress = migrateProgress({ ...freshProgress(), ...newerCopy(localCopy, cloudCopy) });
    migrateMissionKeys(progress);
    normalizeInventory(progress);
    normalizeBadges(progress);
    return progress;
}

export async function saveProgress(progress, { syncCloud = true } = {}) {
    normalizeInventory(progress);
    normalizeBadges(progress);
    const client = await getSupabase();
    if (!client) return { saved: false, authenticated: false, offline: true };
    const { data: { session } } = await client.auth.getSession();
    const user = session?.user;
    if (!user) return { saved: false, authenticated: false, sessionExpired: true };

    const snapshot = { ...JSON.parse(JSON.stringify(progress)), _savedAt: new Date().toISOString() };
    try { localStorage.setItem(accountStorageKey(user.id), JSON.stringify(snapshot)); }
    catch (error) { console.warn('Could not save the account backup on this device:', error); }
    if (!syncCloud) return { savedLocally: true, savedToCloud: false };

    const write = async () => {
      try {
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
      } catch (error) {
        console.warn('Cloud save failed; this account’s device copy is safe:', error);
        return { savedLocally: true, savedToCloud: false, error };
      }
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
    const normalizedEmail = String(email ?? '').trim().toLowerCase();
    const { data, error } = await client.auth.signInWithPassword({ email: normalizedEmail, password });
    if (error) throw error;
    return data.user;
}

export async function signUp(email, password, fullName) {
    const client = await getSupabase();
    if (!client) throw new Error(getSupabaseLoadError()
        ? 'Could not load the Supabase signup library. Check your internet connection or try another network, then reload the game.'
        : 'Supabase URL or publishable key is missing in src/supabase.js.');
    const normalizedEmail = String(email ?? '').trim().toLowerCase();
    const { data, error } = await client.auth.signUp({ email: normalizedEmail, password, options: { data: { full_name: fullName } } });
    if (error) throw error;
    return data.user;
}

export async function resetPassword(email, redirectTo = `${location.origin}${location.pathname}`) {
    const client = await getSupabase();
    if (!client) throw new Error(getSupabaseLoadError()?.message || 'We could not reach the server. Please check your internet connection and try again.');
    const normalizedEmail = String(email ?? '').trim().toLowerCase();
    const { error } = await client.auth.resetPasswordForEmail(normalizedEmail, { redirectTo });
    if (error) throw error;
    return true;
}

export async function exchangeRecoveryCode(code) {
    const client=await getSupabase();if(!client)throw new Error('The account service is unavailable.');
    const {data,error}=await client.auth.exchangeCodeForSession(code);if(error)throw error;return data.session;
}
export async function recoverySession() {
    const client=await getSupabase();if(!client)return {client:null,session:null};
    const {data,error}=await client.auth.getSession();if(error)throw error;return {client,session:data.session};
}
export async function updatePassword(password) {
    const client=await getSupabase();if(!client)throw new Error('The account service is unavailable.');
    const {data,error}=await client.auth.updateUser({password});if(error)throw error;return data.user;
}

export async function signOut() {
    const client = await getSupabase();
    if (!client) throw new Error('The account service is unavailable. Please try again.');
    const authStorageKey = client.auth.storageKey;
    const { error } = await client.auth.signOut();
    if (error) throw error;
    try { if (authStorageKey) localStorage.removeItem(authStorageKey); } catch {}
}

export async function updateAccount(attributes) {
    const client = await getSupabase();
    if (!client) throw new Error('Sign in to update account details.');
    const normalizedAttributes = attributes?.email
        ? { ...attributes, email: String(attributes.email).trim().toLowerCase() }
        : attributes;
    const { data, error } = await client.auth.updateUser(normalizedAttributes);
    if (error) throw error;
    return data.user;
}

export async function currentUser() {
    const client = await getSupabase();
    if (!client) return null;
    const { data: { session } } = await client.auth.getSession();
    return session?.user || null;
}

export async function deleteCurrentAccount() {
    const client = await getSupabase();

    if (!client) {
        throw new Error('Account service is unavailable.');
    }

    const { data: { session }, error: sessionError } =
        await client.auth.getSession();

    if (sessionError || !session?.access_token) {
        throw new Error('Please log in again and try once more.');
    }

    const user = session.user;

    console.log('Calling delete-account Edge Function');

    const { data, error } = await client.functions.invoke(
        'delete-account',
        {
            headers: {
                Authorization: `Bearer ${session.access_token}`
            }
        }
    );

    if (error) {
    console.error('Delete Account Error:', error);
    console.error('Error Context:', error.context);
    throw error;
}

    if (!data?.success) {
        throw new Error(data?.error || 'Account deletion failed.');
    }

    try {
        localStorage.removeItem(accountStorageKey(user.id));
    } catch {}

    try {
        await client.auth.signOut({ scope: 'local' });
    } catch {}

    return true;
}
