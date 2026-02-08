import type { ReactNode } from "react";
import { useTheme } from "./ThemeProvider";
import { CommandPalette } from "./CommandPalette";
import { BookOpen, Search, Menu, Sun, Moon } from "lucide-react";
import { Link } from "react-router-dom";


interface LayoutProps {
    children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
    const { theme, setTheme } = useTheme();

    return (
        <div className="flex min-h-screen w-full bg-background text-foreground">
            {/* Sidebar - Hidden on mobile, fixed on desktop */}
            <aside className="hidden lg:flex w-64 flex-col border-r border-border bg-card p-4">
                <div className="flex items-center gap-2 px-2 py-4 font-bold text-xl tracking-tight">
                    <BookOpen className="h-6 w-6" />
                    <span>Precept</span>
                </div>

                <div className="mt-8 space-y-1">
                    <nav className="space-y-1">
                        <Link to="/" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors">
                            <BookOpen className="h-4 w-4" />
                            Read
                        </Link>
                        <button className="w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors text-left">
                            <Search className="h-4 w-4" />
                            Search (⌘K)
                        </button>
                    </nav>
                </div>

                <div className="mt-auto">
                    <button
                        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
                    >
                        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                        Toggle Theme
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-h-screen">
                <CommandPalette />
                {/* Mobile Header */}
                <header className="lg:hidden flex h-14 items-center justify-between border-b border-border bg-card px-4">
                    <div className="flex items-center gap-2 font-bold">
                        <BookOpen className="h-5 w-5" />
                        <span>Precept</span>
                    </div>
                    <button className="p-2 rounded-md hover:bg-accent">
                        <Menu className="h-5 w-5" />
                    </button>
                </header>

                {/* Content Area */}
                <div className="flex-1 overflow-auto">
                    <div className="container mx-auto max-w-3xl py-8 px-4 lg:px-8">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
}
