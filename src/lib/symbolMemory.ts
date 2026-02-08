export interface SymbolUsage {
    [word: string]: {
        [emoji: string]: {
            count: number;
            lastUsed: number;
        }
    }
}

const STORAGE_KEY = 'precept_symbol_memory';

export const getSymbolMemory = (): SymbolUsage => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch {
        return {};
    }
};

export const recordSymbolUsage = (word: string, emoji: string) => {
    const memory = getSymbolMemory();
    const normalizedWord = word.toLowerCase().replace(/[^\w]/g, ''); // Normalize functionality needed

    if (!memory[normalizedWord]) memory[normalizedWord] = {};
    if (!memory[normalizedWord][emoji]) memory[normalizedWord][emoji] = { count: 0, lastUsed: 0 };

    memory[normalizedWord][emoji].count += 1;
    memory[normalizedWord][emoji].lastUsed = Date.now();

    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
};

export const getSuggestedSymbol = (word: string): string | null => {
    const memory = getSymbolMemory();
    const normalizedWord = word.toLowerCase().replace(/[^\w]/g, '');

    if (!memory[normalizedWord]) return null;

    // Simple heuristic: most frequent
    const emojis = Object.entries(memory[normalizedWord]);
    if (emojis.length === 0) return null;

    emojis.sort((a, b) => b[1].count - a[1].count);

    // Could add threshold, e.g. count > 2
    return emojis[0][0];
};
