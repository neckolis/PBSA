import { openDB, type DBSchema } from 'idb';
import type { ChapterData } from '../../types/bible';

interface BibleDB extends DBSchema {
    chapters: {
        key: string; // Format: "translation_bookId_chapter"
        value: ChapterData & { key: string };
    };
}

const DB_NAME = 'precept-bible-db';
const DB_VERSION = 1;

export const initDB = async () => {
    return openDB<BibleDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
            if (!db.objectStoreNames.contains('chapters')) {
                db.createObjectStore('chapters', { keyPath: 'key' }); // We'll manage keys manually
            }
        },
    });
};

export const getCachedChapter = async (translation: string, bookId: number, chapter: number): Promise<ChapterData | undefined> => {
    const db = await initDB();
    const key = `${translation}_${bookId}_${chapter}`;
    return db.get('chapters', key);
};

export const cacheChapter = async (translation: string, bookId: number, chapter: number, data: ChapterData) => {
    const db = await initDB();
    const key = `${translation}_${bookId}_${chapter}`;
    // Store with composed key if the data doesn't have it, but here we store value directly.
    // Wait, if we use keyPath 'key', the value must contain 'key'.
    // Let's modify the store to use out-of-line keys for simplicity or wrapper object.
    // Actually, let's wrap it.
    await db.put('chapters', { key, ...data });
};
