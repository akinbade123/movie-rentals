import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";

// Dropdown for choosing several genres. Selected genres show as chips.
function GenreMultiSelect({ genres = [], selectedIds = [], onChange }) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    // Close when clicking outside the dropdown.
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const toggleGenre = (genreId) => {
        onChange(
            selectedIds.includes(genreId)
                ? selectedIds.filter((id) => id !== genreId)
                : [...selectedIds, genreId]
        );
    };

    const removeGenre = (genreId) => {
        onChange(selectedIds.filter((id) => id !== genreId));
    };

    const selectedGenres = genres.filter((genre) =>
        selectedIds.includes(genre._id)
    );

    return (
        <div ref={containerRef} className="relative">
            <label className="block text-sm text-gray-300 mb-2">
                Genres
            </label>

            <button
                type="button"
                onClick={() => setIsOpen((current) => !current)}
                aria-expanded={isOpen}
                className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-md bg-crown-ink border border-crown-line px-3 py-2 text-left"
            >
                <div className="flex flex-wrap gap-1.5">
                    {selectedGenres.length === 0 ? (
                        <span className="text-gray-500 text-sm">
                            Select genres
                        </span>
                    ) : (
                        selectedGenres.map((genre) => (
                            <span
                                key={genre._id}
                                className="inline-flex items-center gap-1 rounded bg-crown-raised px-2 py-1 text-xs text-crown-coral-hi"
                            >
                                {genre.name}

                                <X
                                    size={12}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        removeGenre(genre._id);
                                    }}
                                    className="cursor-pointer"
                                />
                            </span>
                        ))
                    )}
                </div>

                <ChevronDown size={17} className="text-gray-400 shrink-0" />
            </button>

            {isOpen && (
                <div className="absolute z-30 left-0 right-0 mt-2 max-h-56 overflow-y-auto rounded-md border border-crown-line bg-crown-surface">
                    {genres.length === 0 ? (
                        <p className="p-4 text-sm text-gray-500">
                            No genres available.
                        </p>
                    ) : (
                        genres.map((genre) => (
                            <button
                                key={genre._id}
                                type="button"
                                onClick={() => toggleGenre(genre._id)}
                                className="w-full flex items-center justify-between px-4 py-3 text-sm text-left hover:bg-crown-raised transition"
                            >
                                <span className="text-gray-300">
                                    {genre.name}
                                </span>

                                {selectedIds.includes(genre._id) && (
                                    <Check
                                        size={16}
                                        className="text-crown-coral"
                                    />
                                )}
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
}

export default GenreMultiSelect;
