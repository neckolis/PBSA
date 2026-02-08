export type MarkType = 'symbol' | 'highlight' | 'underline';

export interface BaseMark {
    id: string; // Unique ID for the mark instance
    type: MarkType;
    timestamp: number;
}

export interface SymbolMark extends BaseMark {
    type: 'symbol';
    emoji: string;
}

export interface HighlightMark extends BaseMark {
    type: 'highlight';
    color: 'yellow' | 'green' | 'blue' | 'pink' | 'purple' | 'orange';
}

export interface UnderlineMark extends BaseMark {
    type: 'underline';
    style: 'single' | 'double' | 'wavy';
}

export type Mark = SymbolMark | HighlightMark | UnderlineMark;

// Structure: BookID -> ChapterID -> VerseID -> WordIndex -> Marks[]
export interface MarkingsMap {
    [bookId: number]: {
        [chapter: number]: {
            [verse: number]: {
                [wordIndex: number]: Mark[];
            };
        };
    };
}
