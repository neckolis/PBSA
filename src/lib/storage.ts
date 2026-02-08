import type { MarkingsMap } from '../types/markings';

const MARKINGS_KEY = 'precept_markings';
const PREFERENCES_KEY = 'precept_preferences';

export interface Preferences {
    translation: 'NASB' | 'ESV';
    theme: 'light' | 'dark' | 'system';
    apiBaseUrl?: string; // For testing or proxy config
}

const DEFAULT_PREFERENCES: Preferences = {
    translation: 'NASB',
    theme: 'system',
};

export const getMarkings = (): MarkingsMap => {
    try {
        const stored = localStorage.getItem(MARKINGS_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (error) {
        console.error('Failed to parse markings:', error);
        return {};
    }
};

export const saveMarkings = (markings: MarkingsMap) => {
    try {
        localStorage.setItem(MARKINGS_KEY, JSON.stringify(markings));
    } catch (error) {
        console.error('Failed to save markings:', error);
    }
};

export const getPreferences = (): Preferences => {
    try {
        const stored = localStorage.getItem(PREFERENCES_KEY);
        return stored ? { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) } : DEFAULT_PREFERENCES;
    } catch (error) {
        return DEFAULT_PREFERENCES;
    }
};

export const savePreferences = (prefs: Preferences) => {
    try {
        localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
    } catch (error) {
        console.error('Failed to save preferences:', error);
    }
};
