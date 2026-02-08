export interface Book {
    id: number;
    name: string;
    chapters: number;
}

export interface Verse {
    pk: number; // Primary key (e.g. verse ID)
    verse: number;
    text: string;
}

export interface ChapterData {
    bookId: number;
    chapter: number;
    verses: Verse[];
}

export type Translation = 'NASB' | 'ESV';

export const BOOKS: Book[] = [
    // Simplified list for now, can expand later or fetch
    { id: 1, name: "Genesis", chapters: 50 },
    { id: 2, name: "Exodus", chapters: 40 },
    // ... full list is long, implementing partial for dev or fetching
];
