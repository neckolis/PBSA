import { useState, useEffect, useCallback } from 'react';
import type { MarkingsMap, Mark } from '../types/markings';

const MAX_HISTORY = 50;
const STORAGE_KEY = 'precept_markings';

interface UseMarkingsReturn {
    markings: MarkingsMap;
    markRange: (bookId: number, chapter: number, selection: { start: number, end: number }, flatWords: any[], type: 'symbol' | 'highlight' | 'underline', value: string) => void;
    clearMarks: (bookId: number, chapter: number, selection: { start: number, end: number }, flatWords: any[], type?: 'symbol' | 'highlight' | 'underline') => void;
    undo: () => void;
    redo: () => void;
    canUndo: boolean;
    canRedo: boolean;
}

export function useMarkings(): UseMarkingsReturn {
    // State
    const [markings, setMarkings] = useState<MarkingsMap>({});
    const [history, setHistory] = useState<MarkingsMap[]>([]);
    const [future, setFuture] = useState<MarkingsMap[]>([]);

    // Load initial
    useEffect(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                setMarkings(parsed);
                // We don't initialize history with stored state to avoid instant undo to empty
            } catch (e) {
                console.error("Failed to load markings", e);
            }
        }
    }, []);

    // Save helper
    const save = (newMarkings: MarkingsMap, addToHistory = true) => {
        if (addToHistory) {
            setHistory(prev => {
                const newHistory = [...prev, markings];
                if (newHistory.length > MAX_HISTORY) return newHistory.slice(newHistory.length - MAX_HISTORY);
                return newHistory;
            });
            setFuture([]); // Clear redo stack on new action
        }

        setMarkings(newMarkings);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newMarkings));
    };

    const undo = useCallback(() => {
        if (history.length === 0) return;

        const previous = history[history.length - 1];
        const newHistory = history.slice(0, history.length - 1);

        setFuture(prev => [markings, ...prev]);
        setHistory(newHistory);
        setMarkings(previous);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(previous));
    }, [history, markings]);

    const redo = useCallback(() => {
        if (future.length === 0) return;

        const next = future[0];
        const newFuture = future.slice(1);

        setHistory(prev => [...prev, markings]);
        setFuture(newFuture);
        setMarkings(next);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }, [future, markings]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
                e.preventDefault();
                if (e.shiftKey) {
                    redo();
                } else {
                    undo();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [undo, redo]);

    // Actions
    const markRange = useCallback((bookId: number, chapter: number, selection: { start: number, end: number }, flatWords: any[], type: 'symbol' | 'highlight' | 'underline', value: string) => {
        const newMarkings = JSON.parse(JSON.stringify(markings)); // Deep clone
        const start = Math.min(selection.start, selection.end);
        const end = Math.max(selection.start, selection.end);
        let changed = false;

        for (let i = start; i <= end; i++) {
            const word = flatWords[i];
            if (!word) continue;

            if (!newMarkings[bookId]) newMarkings[bookId] = {};
            if (!newMarkings[bookId][chapter]) newMarkings[bookId][chapter] = {};
            if (!newMarkings[bookId][chapter][word.verseNum]) newMarkings[bookId][chapter][word.verseNum] = {};
            if (!newMarkings[bookId][chapter][word.verseNum][word.wordIndex]) newMarkings[bookId][chapter][word.verseNum][word.wordIndex] = [];

            const wordMarks = newMarkings[bookId][chapter][word.verseNum][word.wordIndex];

            // Mark Creation
            const newMark: Mark = {
                id: crypto.randomUUID(),
                timestamp: Date.now(),
                type,
                ...(type === 'symbol' ? { emoji: value } : {}),
                ...(type === 'highlight' ? { color: value } : {}),
                ...(type === 'underline' ? { style: value } : {}),
            } as Mark;

            // Logic check: Highlight replaces highlight
            if (type === 'highlight') {
                const idx = wordMarks.findIndex((m: Mark) => m.type === 'highlight');
                if (idx !== -1) wordMarks.splice(idx, 1);
            }
            // Underline replaces underline
            if (type === 'underline') {
                const idx = wordMarks.findIndex((m: Mark) => m.type === 'underline');
                if (idx !== -1) wordMarks.splice(idx, 1);
            }

            wordMarks.push(newMark);
            changed = true;

            if (type === 'symbol') {
                import('../lib/symbolMemory').then(({ recordSymbolUsage }) => {
                    recordSymbolUsage(word.word, value);
                });
            }
        }

        if (changed) save(newMarkings);
    }, [markings]);

    const clearMarks = useCallback((bookId: number, chapter: number, selection: { start: number, end: number }, flatWords: any[], type?: 'symbol' | 'highlight' | 'underline') => {
        const newMarkings = JSON.parse(JSON.stringify(markings));
        const start = Math.min(selection.start, selection.end);
        const end = Math.max(selection.start, selection.end);
        let changed = false;

        for (let i = start; i <= end; i++) {
            const word = flatWords[i];
            if (word && newMarkings[bookId]?.[chapter]?.[word.verseNum]?.[word.wordIndex]) {
                if (type) {
                    // Filter out specific type
                    const marks = newMarkings[bookId][chapter][word.verseNum][word.wordIndex];
                    const initialLength = marks.length;
                    newMarkings[bookId][chapter][word.verseNum][word.wordIndex] = marks.filter((m: Mark) => m.type !== type);
                    if (newMarkings[bookId][chapter][word.verseNum][word.wordIndex].length !== initialLength) {
                        changed = true;
                    }
                    // Cleanup empty arrays?
                    if (newMarkings[bookId][chapter][word.verseNum][word.wordIndex].length === 0) {
                        delete newMarkings[bookId][chapter][word.verseNum][word.wordIndex];
                    }
                } else {
                    // Clear all
                    delete newMarkings[bookId][chapter][word.verseNum][word.wordIndex];
                    changed = true;
                }
            }
        }

        if (changed) save(newMarkings);
    }, [markings]);

    return {
        markings,
        markRange,
        clearMarks,
        undo,
        redo,
        canUndo: history.length > 0,
        canRedo: future.length > 0
    };
}
