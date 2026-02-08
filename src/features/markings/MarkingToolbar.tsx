import { useEffect, useState } from 'react';
import { Bold, Highlighter, Smile, Trash2 } from "lucide-react";
import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';
import clsx from 'clsx';
import { getSuggestedSymbol } from '../../lib/symbolMemory';

interface MarkingToolbarProps {
    position: { top: number; left: number };
    onMark: (type: 'symbol' | 'highlight' | 'underline', value: string) => void;
    onClear: (type?: 'symbol' | 'highlight' | 'underline') => void;
    mobile?: boolean;
    selectedText?: string;
}

export function MarkingToolbar({ onMark, onClear, position, mobile, selectedText }: MarkingToolbarProps) {
    const [activeTool, setActiveTool] = useState<'symbol' | 'highlight' | 'underline' | 'clear' | null>('symbol');
    const [suggestion, setSuggestion] = useState<string | null>(null);

    useEffect(() => {
        if (selectedText) {
            setSuggestion(getSuggestedSymbol(selectedText));
        } else {
            setSuggestion(null);
        }
    }, [selectedText]);

    const highlightColors = [
        { name: 'yellow', value: 'yellow' }, // We pass the name, and Reader handles the color value mapping
        { name: 'green', value: 'green' },
        { name: 'blue', value: 'blue' },
        { name: 'pink', value: 'pink' },
        { name: 'purple', value: 'purple' },
        { name: 'orange', value: 'orange' },
    ];

    const underlineStyles = [
        { name: 'solid', label: 'Solid' },
        { name: 'double', label: 'Double' },
        { name: 'wavy', label: 'Wavy' },
    ];

    return (
        <div
            className={clsx(
                "marking-toolbar", // Identifier for click-outside logic
                "z-50 flex flex-col gap-2 p-1 bg-popover text-popover-foreground shadow-md rounded-lg border animate-in fade-in zoom-in duration-200",
                mobile ? "fixed bottom-4 left-4 right-4" : "absolute -translate-y-full -translate-x-1/2 mb-2"
            )}
            style={!mobile ? { top: position.top, left: position.left } : undefined}
        >
            {/* Quick Suggestion */}
            {suggestion && !activeTool && (
                <button
                    className="flex items-center gap-2 p-2 text-sm hover:bg-muted rounded w-full justify-center"
                    onClick={() => onMark('symbol', suggestion)}
                >
                    <span className="text-lg leading-none">{suggestion}</span>
                    <span className="text-muted-foreground text-xs">Suggested</span>
                </button>
            )}

            <div className="flex items-center gap-1">
                <button
                    className={clsx("p-2 rounded hover:bg-muted transition-colors", activeTool === 'symbol' && "bg-muted text-primary")}
                    onClick={() => setActiveTool(activeTool === 'symbol' ? null : 'symbol')}
                    title="Add Symbol"
                >
                    <Smile className="h-4 w-4" />
                </button>
                <button
                    className={clsx("p-2 rounded hover:bg-muted transition-colors", activeTool === 'highlight' && "bg-muted text-primary")}
                    onClick={() => setActiveTool(activeTool === 'highlight' ? null : 'highlight')}
                    title="Highlight"
                >
                    <Highlighter className="h-4 w-4" />
                </button>
                <button
                    className={clsx("p-2 rounded hover:bg-muted transition-colors", activeTool === 'underline' && "bg-muted text-primary")}
                    onClick={() => setActiveTool(activeTool === 'underline' ? null : 'underline')}
                    title="Underline"
                >
                    <Bold className="h-4 w-4" />
                </button>
                <div className="w-px h-4 bg-border mx-1" />
                <button
                    className={clsx("p-2 rounded hover:bg-destructive/10 transition-colors", activeTool === 'clear' ? "bg-destructive/20 text-destructive" : "text-destructive")}
                    onClick={() => setActiveTool(activeTool === 'clear' ? null : 'clear')}
                    title="Clear Marks"
                >
                    <Trash2 className="h-4 w-4" />
                </button>
            </div>

            {/* Popovers */}
            {activeTool === 'symbol' && (
                <div className="p-2 w-[400px]"> {/* Explicit wider width */}
                    <Picker
                        data={data}
                        theme="auto"
                        previewPosition="none"
                        skinTonePosition="none"
                        searchPosition="top"
                        navPosition="top"
                        perLine={10} // More per line = wider/shorter
                        emojiSize={24}
                        emojiButtonSize={32}
                        maxFrequentRows={0} // Remove recent to save space
                        dynamicWidth={true}
                        autoFocus={true}
                        onEmojiSelect={(emoji: any) => onMark('symbol', emoji.native)}
                    />
                </div>
            )}

            {activeTool === 'highlight' && (
                <div className="grid grid-cols-6 gap-1 p-2">
                    {highlightColors.map(c => (
                        <button
                            key={c.name}
                            className={`w-6 h-6 rounded-full border border-border/50 hover:scale-110 transition-transform bg-${c.value}-200 dark:bg-${c.value}-900`}
                            // Since tailwind classes need safelisting, we might rely on style for preview
                            style={{ backgroundColor: getPreviewColor(c.value) }}
                            onClick={() => onMark('highlight', c.value)}
                            title={c.name}
                        />
                    ))}
                </div>
            )}

            {activeTool === 'underline' && (
                <div className="flex flex-col gap-1 p-2 min-w-[100px]">
                    {underlineStyles.map(s => (
                        <button
                            key={s.name}
                            className="px-2 py-1 text-sm text-left hover:bg-muted rounded"
                            style={{ textDecoration: s.name === 'double' ? 'underline double' : s.name === 'wavy' ? 'underline wavy' : 'underline' }}
                            onClick={() => onMark('underline', s.name)}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
            )}

            {activeTool === 'clear' && (
                <div className="flex flex-col gap-1 p-2 min-w-[100px]">
                    <button
                        className="px-2 py-1 text-sm text-left hover:bg-muted rounded text-destructive"
                        onClick={() => onClear()}
                    >
                        Clear All
                    </button>
                    <button
                        className="px-2 py-1 text-sm text-left hover:bg-muted rounded"
                        onClick={() => onClear('highlight')}
                    >
                        Highlights
                    </button>
                    <button
                        className="px-2 py-1 text-sm text-left hover:bg-muted rounded"
                        onClick={() => onClear('symbol')}
                    >
                        Symbols
                    </button>
                    <button
                        className="px-2 py-1 text-sm text-left hover:bg-muted rounded"
                        onClick={() => onClear('underline')}
                    >
                        Underlines
                    </button>
                </div>
            )}
        </div>
    );
}

function getPreviewColor(name: string) {
    const map: Record<string, string> = {
        yellow: '#fef08a',
        green: '#bbf7d0',
        blue: '#bfdbfe',
        pink: '#fbcfe8',
        purple: '#e9d5ff',
        orange: '#fed7aa',
    };
    return map[name];
}
