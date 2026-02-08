import type { ChapterData, Verse } from '../../types/bible';
import { getCachedChapter, cacheChapter } from './db';

const API_BASE_URL = 'https://bolls.life/get-text';

export const fetchChapter = async (translation: string, bookId: number, chapter: number): Promise<ChapterData> => {
    // Check cache first
    const cached = await getCachedChapter(translation, bookId, chapter);
    if (cached) {
        return cached;
    }

    // Fetch from API
    try {
        const response = await fetch(`${API_BASE_URL}/${translation}/${bookId}/${chapter}/`);
        if (!response.ok) {
            throw new Error(`Failed to fetch chapter: ${response.statusText}`);
        }

        const data = await response.json();

        // Transform bolls.life response to our format
        // bolls.life returns objects like: { pk: number, verse: number, text: string }[]
        // But verify the structure. Usually it's an array of objects.

        const verses: Verse[] = data.map((v: any) => ({
            pk: v.pk,
            verse: v.verse,
            text: v.text,
        }));

        const chapterData: ChapterData = {
            bookId,
            chapter,
            verses,
        };

        // Cache it
        await cacheChapter(translation, bookId, chapter, chapterData);

        return chapterData;
    } catch (error) {
        console.error('Error fetching chapter:', error);
        throw error;
    }
};

export const searchBible = async (translation: string, query: string): Promise<any> => {
    try {
        const response = await fetch(`https://bolls.life/search/${translation}/?q=${encodeURIComponent(query)}`);
        if (!response.ok) {
            throw new Error(`Failed to search: ${response.statusText}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error searching:', error);
        throw error;
    }
};
