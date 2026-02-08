import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchChapter } from "../../lib/bible/api";
import type { ChapterData } from "../../types/bible";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import clsx from "clsx";
import { MarkingToolbar } from "../markings/MarkingToolbar";
import type { HighlightMark, UnderlineMark, SymbolMark } from "../../types/markings";
import { useMarkings } from "../../hooks/useMarkings";

// ... (rest of imports are fine)

// ...



export function BibleReader() {
    const { translation = "NASB", bookId, chapter } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState<ChapterData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Selection Logic
    // We flatten the chapter into a linear array of words for easier navigation
    const [flatWords, setFlatWords] = useState<FlattenedWord[]>([]);

    // Cursor position (index in flatWords)
    const [cursorIndex, setCursorIndex] = useState<number | null>(null); // null means no specific word focused

    // Selection range (indices in flatWords)
    // If selection start === end, it's a single word selection
    const [selection, setSelection] = useState<SelectionRange | null>(null);

    // Toolbar Positioning
    const [toolbarPos, setToolbarPos] = useState<{ top: number; left: number } | undefined>(undefined);
    const readerRef = useRef<HTMLDivElement>(null);

    // Toolbar Logic
    useEffect(() => {
        if (selection && flatWords.length > 0) {
            // Calculate position
            const startIdx = Math.min(selection.start, selection.end);
            const endIdx = Math.max(selection.start, selection.end);

            const startId = flatWords[startIdx]?.id;
            const endId = flatWords[endIdx]?.id;

            if (startId && endId) {
                const startEl = document.getElementById(startId);
                const endEl = document.getElementById(endId);
                const containerEl = readerRef.current;

                if (startEl && endEl && containerEl) {
                    const containerRect = containerEl.getBoundingClientRect();
                    const startRect = startEl.getBoundingClientRect();
                    const endRect = endEl.getBoundingClientRect();

                    // Calculate initial top position (above text)
                    let top = Math.min(startRect.top, endRect.top) - containerRect.top;
                    const left = Math.min(startRect.left, endRect.left);
                    const right = Math.max(startRect.right, endRect.right);
                    const centerLeft = (left + right) / 2 - containerRect.left;

                    // Toolbar height approx 50px + padding. Check if it goes off screen top.
                    // We need to account for sticky headers or browser chrome.
                    // Let's us viewport relative coordinates directly.
                    const viewportTop = startRect.top;
                    const FLIP_THRESHOLD = 250; // Pixels from top of viewport

                    if (viewportTop < FLIP_THRESHOLD) {
                        // Flip to bottom
                        top = Math.max(startRect.bottom, endRect.bottom) - containerRect.top + 20;
                    } else {
                        // Default top
                        top -= 10;
                    }

                    // Keep left within bounds
                    // We assume toolbar width approx 300px (or dynamic).
                    // Let's constrain centerLeft to be within 10px of container width.
                    // actually CSS translate -50% handles centering, we just need to ensure left isn't < 0 or > width
                    // But typically centerLeft is fine unless word is at very edge.

                    setToolbarPos({ top, left: centerLeft });
                }
            }
        } else {
            setToolbarPos(undefined);
        }
    }, [selection, flatWords]);

    // Click away listener to dismiss selection
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            // Check if click is on a word (handled by handleWordClick)
            const target = event.target as HTMLElement;
            if (target.closest('[id^="word-"]')) return;

            // If click is not on toolbar and not on a word, clear selection
            // The toolbar is rendered inside BibleReader, so we can check ref if we had one for toolbar.
            // We'll pass a ref or add a specific class to toolbar to check.
            if (target.closest('.marking-toolbar')) return;

            if (selection) {
                setSelection(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [selection]);

    // Markings Hook
    const { markings, markRange, clearMarks } = useMarkings();

    const handleMark = (type: 'symbol' | 'highlight' | 'underline', value: string) => {
        if (!selection || !bookId || !chapter) return;

        const bId = parseInt(bookId);
        const cId = parseInt(chapter);

        markRange(bId, cId, selection, flatWords, type, value);

        setSelection(null);
    };

    const handleClear = (type?: 'symbol' | 'highlight' | 'underline') => {
        if (!selection || !bookId || !chapter) return;
        const bId = parseInt(bookId);
        const cId = parseInt(chapter);
        clearMarks(bId, cId, selection, flatWords, type);
        setSelection(null);
    };

    useEffect(() => {
        if (!bookId || !chapter) return;

        setLoading(true);
        setError(null);
        setCursorIndex(null);
        setSelection(null);

        fetchChapter(translation, parseInt(bookId), parseInt(chapter))
            .then((d) => {
                setData(d);
                // Flatten
                const words: FlattenedWord[] = [];
                d.verses.forEach((v) => {
                    const vWords = v.text.split(/\s+/); // TODO: better tokenization
                    vWords.forEach((word, wIndex) => {
                        if (!word) return; // skip empty splits
                        words.push({
                            word,
                            versePk: v.pk,
                            verseNum: v.verse,
                            wordIndex: wIndex,
                            id: `word-${v.pk}-${wIndex}`
                        });
                    });
                });
                setFlatWords(words);
                setLoading(false);
            })
            .catch((e) => {
                console.error(e);
                setError("Failed to load chapter.");
                setLoading(false);
            });
    }, [translation, bookId, chapter]);

    // Keyboard Navigation & Shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if input focused (except check specific non-inputs if needed)
            if (document.activeElement?.tagName === "INPUT") return;

            // Cmd+U for Underline Cycling
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'u') {
                e.preventDefault();
                if (!selection) return;

                // Get current underline state of the first word in selection
                // Logic: check first word, cycle: none -> solid -> double -> wavy -> none
                const start = Math.min(selection.start, selection.end);
                const word = flatWords[start];
                if (!word) return;

                const marks = getMarks(word.verseNum, word.wordIndex);
                const currentUnderline = marks.find((m: any) => m.type === 'underline') as UnderlineMark | undefined;

                let nextStyle = 'single';
                if (currentUnderline) {
                    if (currentUnderline.style === 'single') nextStyle = 'double';
                    else if (currentUnderline.style === 'double') nextStyle = 'wavy';
                    else nextStyle = 'none'; // Will trigger clear
                }

                if (nextStyle === 'none') {
                    handleClear('underline');
                } else {
                    handleMark('underline', nextStyle);
                }
                return;
            }

            // Navigation
            if (!flatWords.length) return;

            // Option + Arrow (Word Nav)
            // macOS standard is Option+Left/Right to jump words.
            // We want this to be the primary way or "always nav"
            if (e.altKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
                e.preventDefault();
                const direction = e.key === "ArrowRight" ? 1 : -1;

                setCursorIndex(prev => {
                    if (prev === null) return direction === 1 ? 0 : flatWords.length - 1;
                    const next = Math.max(0, Math.min(flatWords.length - 1, prev + direction));

                    if (e.shiftKey) {
                        setSelection(currSel => {
                            const start = currSel ? currSel.start : prev;
                            return { start, end: next };
                        });
                    } else {
                        setSelection({ start: next, end: next });
                    }
                    return next;
                });
                return;
            }

            // Normal Arrow Keys (retain existing logic or minimal move)
            if (e.key === "ArrowRight") {
                if (e.metaKey) return; // Allow browser back/fwd?
                e.preventDefault();
                setCursorIndex(prev => {
                    const next = prev === null ? 0 : Math.min(prev + 1, flatWords.length - 1);
                    if (e.shiftKey) {
                        setSelection(currSel => {
                            const start = currSel ? currSel.start : (prev === null ? 0 : prev);
                            return { start, end: next };
                        });
                    } else {
                        setSelection({ start: next, end: next });
                    }
                    return next;
                });
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                setCursorIndex(prev => {
                    const next = prev === null ? 0 : Math.max(prev - 1, 0);
                    if (e.shiftKey) {
                        setSelection(currSel => {
                            const start = currSel ? currSel.start : (prev === null ? 0 : prev);
                            return { start, end: next };
                        });
                    } else {
                        setSelection({ start: next, end: next });
                    }
                    return next;
                });
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [flatWords, selection, markings]); // Add dependencies for shortcuts

    const handleWordClick = (index: number, shiftKey: boolean) => {
        setCursorIndex(index);
        if (shiftKey && selection) {
            // Extend selection from anchor
            setSelection(prev => ({ start: prev!.start, end: index }));
        } else {
            setSelection({ start: index, end: index });
        }
    };

    const isSelected = (index: number) => {
        if (!selection) return false;
        const start = Math.min(selection.start, selection.end);
        const end = Math.max(selection.start, selection.end);
        return index >= start && index <= end;
    };

    const isCursor = (index: number) => cursorIndex === index;

    // Helper to get marks for a word
    const getMarks = (verseNum: number, wordIndex: number) => {
        if (!bookId || !chapter) return [];
        const bId = parseInt(bookId);
        const cId = parseInt(chapter);
        return markings[bId]?.[cId]?.[verseNum]?.[wordIndex] || [];
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[50vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-[50vh] text-destructive">
                <p>{error}</p>
                <button
                    onClick={() => window.location.reload()}
                    className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-md"
                >
                    Retry
                </button>
            </div>
        );
    }

    if (!data) return null;

    // Get selected text for symbol suggestion
    const selectedText = selection && flatWords.length
        ? flatWords.slice(Math.min(selection.start, selection.end), Math.max(selection.start, selection.end) + 1).map(w => w.word).join(' ')
        : '';

    return (
        <div className="max-w-2xl mx-auto font-serif pb-32 focus:outline-none relative" tabIndex={0} ref={readerRef}>
            {/* Toolbar */}
            {selection && toolbarPos && (
                <MarkingToolbar
                    position={toolbarPos}
                    onMark={handleMark}
                    onClear={handleClear}
                    mobile={window.innerWidth < 768}
                    selectedText={selectedText}
                />
            )}

            {/* Chapter Header */}
            <div className="mb-8 flex items-center justify-between">
                <button
                    className="p-2 hover:bg-accent rounded-full disabled:opacity-50"
                    disabled={parseInt(chapter!) <= 1}
                    onClick={() => navigate(`/read/${translation}/${bookId}/${parseInt(chapter!) - 1}`)}
                >
                    <ChevronLeft className="h-6 w-6" />
                </button>

                <h1 className="text-3xl font-bold tracking-tight">
                    Chapter {chapter}
                </h1>

                <button
                    className="p-2 hover:bg-accent rounded-full"
                    onClick={() => navigate(`/read/${translation}/${bookId}/${parseInt(chapter!) + 1}`)}
                >
                    <ChevronRight className="h-6 w-6" />
                </button>
            </div>

            {/* Text Content */}
            <div className="space-y-6 text-xl leading-loose">
                {/* Group flattened words by verse for display structure */}
                {data.verses.map((verse) => {
                    // Find words belonging to this verse
                    // This is a bit inefficient (O(N^2)) but for ~50 verses it's fine.
                    // Better: we know the range.
                    // Or construct valid DOM from flatWords.
                    // Let's iterate flatWords and chunk them.
                    return (
                        <div key={verse.pk} className="relative pl-4">
                            <span className="absolute left-0 top-1 text-xs text-muted-foreground select-none font-sans font-medium">
                                {verse.verse}
                            </span>
                            <p className="inline leading-[2.5rem]">
                                {flatWords.filter(w => w.versePk === verse.pk).map((w) => {
                                    const originalIndex = flatWords.indexOf(w); // Optimization needed later
                                    const selected = isSelected(originalIndex);
                                    const cursor = isCursor(originalIndex);
                                    const marks = getMarks(w.verseNum, w.wordIndex);

                                    // Visual Logic
                                    const highlight = marks.find((m: any) => m.type === 'highlight') as HighlightMark | undefined;
                                    const underline = marks.find((m: any) => m.type === 'underline') as UnderlineMark | undefined;
                                    const symbols = marks.filter((m: any) => m.type === 'symbol') as SymbolMark[];

                                    return (
                                        <span
                                            key={w.id}
                                            id={w.id}
                                            className={clsx(
                                                "cursor-pointer rounded px-0.5 transition-colors mx-0.5 inline-block border border-transparent select-none relative group",
                                                selected && "bg-primary/20",
                                                cursor && !selected && "border-primary", // Only show cursor border if not selected? Or both?
                                                // Highlight styles
                                                highlight && `bg-${highlight.color}-200 dark:bg-${highlight.color}-900` // Tailwind dynamic classes might not work if not safe-listed
                                                // Better to use style prop for dynamic colors
                                            )}
                                            style={{
                                                backgroundColor: highlight ? getHighlightColor(highlight.color as string) : undefined,
                                                textDecoration: underline ? (underline.style === 'double' ? 'underline double' : underline.style === 'wavy' ? 'underline wavy' : 'underline') : undefined,
                                                textDecorationColor: underline ? 'currentColor' : undefined
                                            }}
                                            onClick={(e) => handleWordClick(originalIndex, e.shiftKey)}
                                        >
                                            {/* Render symbols above word */}
                                            {symbols.length > 0 && (
                                                <span className="absolute -top-5 left-1/2 -translate-x-1/2 flex gap-0.5 pointer-events-none whitespace-nowrap z-10" style={{ fontSize: '1.25rem', lineHeight: 1 }}> {/* Increased size */}
                                                    {symbols.map(s => <span key={s.id} className="drop-shadow-sm filter brightness-110 contrast-125">{s.emoji}</span>)} {/* Improve visibility */}
                                                </span>
                                            )}
                                            {w.word}
                                        </span>
                                    );
                                })}
                            </p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// Helper for highlight colors
function getHighlightColor(name: string) {
    // For now we only support background highlights with opacity
    const map: Record<string, string> = {
        yellow: 'rgba(253, 224, 71, 0.3)',
        green: 'rgba(134, 239, 172, 0.3)',
        blue: 'rgba(147, 197, 253, 0.3)',
        pink: 'rgba(249, 168, 212, 0.3)',
        purple: 'rgba(216, 180, 254, 0.3)',
        orange: 'rgba(253, 186, 116, 0.3)',
    };
    return map[name];
}
interface FlattenedWord {
    word: string;
    versePk: number;
    verseNum: number;
    wordIndex: number;
    id: string; // unique key
}

interface SelectionRange {
    start: number;
    end: number;
}
