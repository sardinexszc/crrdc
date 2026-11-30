"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    itemsPerPage: number;
    totalItems: number;
}

export default function Pagination({
    currentPage,
    totalPages,
    onPageChange,
    itemsPerPage,
    totalItems,
}: PaginationProps) {
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    const getVisiblePages = () => {
        const delta = 2;
        const range = [];
        const rangeWithDots = [];

        for (
            let i = Math.max(2, currentPage - delta);
            i <= Math.min(totalPages - 1, currentPage + delta);
            i++
        ) {
            range.push(i);
        }

        if (currentPage - delta > 2) {
            rangeWithDots.push(1, "...");
        } else {
            rangeWithDots.push(1);
        }

        rangeWithDots.push(...range);

        if (currentPage + delta < totalPages - 1) {
            rangeWithDots.push("...", totalPages);
        } else if (totalPages > 1) {
            rangeWithDots.push(totalPages);
        }

        return rangeWithDots;
    };

    if (totalPages <= 1) return null;

    const navButton =
        "inline-flex h-9 items-center gap-1 rounded-full border border-white/80 bg-white/70 px-3.5 text-sm font-medium text-ink backdrop-blur transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50";

    return (
        <nav aria-label="Pagination" className="mt-4 flex w-full flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-ink-muted" aria-live="polite">
                Showing {startItem} to {endItem} of {totalItems} results
            </p>

            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                    className={navButton}
                >
                    <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                    <span className="hidden sm:inline">Previous</span>
                </button>

                {getVisiblePages().map((page, index) =>
                    page === "..." ? (
                        <span key={`dots-${index}`} aria-hidden="true" className="px-1 text-ink-muted">…</span>
                    ) : (
                        <button
                            key={page}
                            type="button"
                            onClick={() => onPageChange(page as number)}
                            aria-label={`Page ${page}`}
                            aria-current={page === currentPage ? "page" : undefined}
                            className={`hidden h-9 min-w-9 rounded-full px-2 text-sm font-medium transition-colors sm:inline-flex sm:items-center sm:justify-center ${
                                page === currentPage
                                    ? "bg-brand-950 text-white"
                                    : "border border-white/80 bg-white/70 text-ink hover:bg-white"
                            }`}
                        >
                            {page}
                        </button>
                    )
                )}
                <span className="px-2 text-sm text-ink-muted sm:hidden">
                    {currentPage} / {totalPages}
                </span>

                <button
                    type="button"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    aria-label="Next page"
                    className={navButton}
                >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </button>
            </div>
        </nav>
    );
}
