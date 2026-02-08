import { useEffect, useState, useCallback } from "react";
import { Command } from "cmdk";
import { useNavigate } from "react-router-dom";
import { BookOpen, Search, Moon, Sun, Loader2 } from "lucide-react";
import { BIBLE_BOOKS } from "../lib/bible/constants";
import { useTheme } from "./ThemeProvider";
import { searchBible } from "../lib/bible/api";
import { debounce } from "lodash-es";

export function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { setTheme, theme } = useTheme();

    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setOpen((open) => !open);
            }
        };

        document.addEventListener("keydown", down);
        return () => document.removeEventListener("keydown", down);
    }, []);

    const search = useCallback(
        debounce(async (q: string) => {
            if (!q || q.length < 3) {
                setResults([]);
                setLoading(false);
                return;
            }
            setLoading(true);
            try {
                // Default to NASB or user pref? Using NASB for now
                const data = await searchBible('NASB', q);
                setResults(data.slice(0, 10)); // Limit to 10
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        }, 500),
        []
    );

    useEffect(() => {
        search(query);
    }, [query, search]);

    const runCommand = (command: () => void) => {
        setOpen(false);
        command();
    };

    return (
        <Command.Dialog
            open={open}
            onOpenChange={setOpen}
            label="Global Command Menu"
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-popover border border-border rounded-xl shadow-2xl overflow-hidden p-2 z-[100]"
        >
            <div className="flex items-center border-b border-border px-3" cmdk-input-wrapper="">
                <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                <Command.Input
                    placeholder="Search Bible or navigate..."
                    value={query}
                    onValueChange={setQuery}
                    className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                />
            </div>

            <Command.List className="max-h-[300px] overflow-y-auto overflow-x-hidden pt-2">
                <Command.Empty className="py-6 text-center text-sm">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "No results found."}
                </Command.Empty>

                {results.length > 0 && (
                    <Command.Group heading="Search Results">
                        {results.map((res) => (
                            <Command.Item
                                key={res.pk}
                                onSelect={() => runCommand(() => navigate(`/read/NASB/${res.book}/${res.chapter}`))}
                                className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground"
                            >
                                <BookOpen className="mr-2 h-4 w-4 shrink-0 opacity-70" />
                                <span className="truncate">
                                    {BIBLE_BOOKS.find(b => b.id === res.book)?.name} {res.chapter}:{res.verse} - <span className="text-muted-foreground">{res.text}</span>
                                </span>
                            </Command.Item>
                        ))}
                    </Command.Group>
                )}

                {!query && (
                    <Command.Group heading="Navigation">
                        {BIBLE_BOOKS.slice(0, 5).map((book) => (
                            <Command.Item
                                key={book.id}
                                onSelect={() => runCommand(() => navigate(`/read/NASB/${book.id}/1`))}
                                className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground"
                            >
                                <BookOpen className="mr-2 h-4 w-4 shrink-0 opacity-70" />
                                <span>Go to {book.name}</span>
                            </Command.Item>
                        ))}
                    </Command.Group>
                )}

                {/* Always show Book Matches if query exists, regardless of loading state */}
                {query && (
                    <Command.Group heading="Book Matching">
                        {BIBLE_BOOKS.filter(b => {
                            const q = query.toLowerCase().replace(/\s+/g, '');
                            const name = b.name.toLowerCase().replace(/\s+/g, '');
                            // Simple fuzzy: check if name includes query or starts with it
                            if (name.includes(q)) return true;
                            if (q.match(/^\d/) && name.startsWith(q)) return true;
                            // Abbreviations
                            const abbreviations: Record<string, string[]> = {
                                'genesis': ['gen', 'gn'],
                                'exodus': ['ex', 'exod'],
                                'leviticus': ['lev', 'lv'],
                                'numbers': ['num', 'nm'],
                                'deuteronomy': ['deut', 'dt'],
                                'joshua': ['josh'],
                                'judges': ['judg', 'jdg'],
                                'ruth': ['ru'],
                                '1samuel': ['1sam', '1sa'],
                                '2samuel': ['2sam', '2sa'],
                                '1kings': ['1kgs', '1ki'],
                                '2kings': ['2kgs', '2ki'],
                                '1chronicles': ['1chron', '1ch'],
                                '2chronicles': ['2chron', '2ch'],
                                'ezra': ['ezr'],
                                'nehemiah': ['neh', 'ne'],
                                'esther': ['esth', 'es'],
                                'job': ['jb'],
                                'psalms': ['ps', 'psalm', 'pss'],
                                'proverbs': ['prov', 'prv'],
                                'ecclesiastes': ['eccl', 'ec'],
                                'songofsolomon': ['song', 'so', 'cant'],
                                'isaiah': ['isa', 'is'],
                                'jeremiah': ['jer', 'jr'],
                                'lamentations': ['lam', 'lm'],
                                'ezekiel': ['ezek', 'ez'],
                                'daniel': ['dan', 'dn'],
                                'hosea': ['hos', 'ho'],
                                'joel': ['jl'],
                                'amos': ['am'],
                                'obadiah': ['obad', 'ob'],
                                'jonah': ['jon'],
                                'micah': ['mic', 'mc'],
                                'nahum': ['nah', 'na'],
                                'habakkuk': ['hab', 'hb'],
                                'zephaniah': ['zeph', 'zp'],
                                'haggai': ['hag', 'hg'],
                                'zechariah': ['zech', 'zc'],
                                'malachi': ['mal', 'ml'],
                                'matthew': ['matt', 'mt'],
                                'mark': ['mk', 'mrk'],
                                'luke': ['lk', 'luc'],
                                'john': ['jn', 'jhn'],
                                'acts': ['ac'],
                                'romans': ['rom', 'rm'],
                                '1corinthians': ['1cor', '1co'],
                                '2corinthians': ['2cor', '2co'],
                                'galatians': ['gal', 'ga'],
                                'ephesians': ['eph', 'ep'],
                                'philippians': ['phil', 'php'],
                                'colossians': ['col', 'co'],
                                '1thessalonians': ['1thess', '1th'],
                                '2thessalonians': ['2thess', '2th'],
                                '1timothy': ['1tim', '1ti'],
                                '2timothy': ['2tim', '2ti'],
                                'titus': ['tit', 'ti'],
                                'philemon': ['philem', 'phm'],
                                'hebrews': ['heb'],
                                'james': ['jas', 'jm'],
                                '1peter': ['1pet', '1pe'],
                                '2peter': ['2pet', '2pe'],
                                '1john': ['1jn', '1j'],
                                '2john': ['2jn', '2j'],
                                '3john': ['3jn', '3j'],
                                'jude': ['jd'],
                                'revelation': ['rev', 'rv']
                            };
                            const abbrs = abbreviations[name] || [];
                            return abbrs.some(a => a.startsWith(q));
                        }).map((book) => (
                            <Command.Item
                                key={book.id}
                                onSelect={() => runCommand(() => navigate(`/read/NASB/${book.id}/1`))}
                                className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground"
                            >
                                <BookOpen className="mr-2 h-4 w-4 shrink-0 opacity-70" />
                                <span>Go to {book.name}</span>
                            </Command.Item>
                        ))}
                    </Command.Group>
                )}

                <Command.Group heading="Settings">
                    <Command.Item
                        onSelect={() => runCommand(() => setTheme(theme === 'dark' ? 'light' : 'dark'))}
                        className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground"
                    >
                        {theme === 'dark' ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                        <span>Toggle Theme</span>
                    </Command.Item>
                </Command.Group>
            </Command.List>
        </Command.Dialog>
    );
}
