
import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";

import Artwork from "../components/brand/Artwork";
import EmptyState from "../components/EmptyState";
import MovieGrid from "../components/MovieGrid";
import PageHeader from "../components/PageHeader";
import LoadError from "../components/LoadError";
import { GenresSkeleton, SlowNotice } from "../components/Skeletons";
import useMovies from "../hooks/useMovies";
import { getMoviePoster, getPosterSmall } from "../utils/movie";

const genres = [
    {
        name: "Action and adventure",
        slug: "action-and-adventure",
    },
    {
        name: "Comedy",
        slug: "comedy",
    },
    {
        name: "Documentary",
        slug: "documentary",
    },
    {
        name: "Drama",
        slug: "drama",
    },
    {
        name: "Fantasy",
        slug: "fantasy",
    },
    {
        name: "Horror",
        slug: "horror",
    },
    {
        name: "Kids",
        slug: "kids",
    },
    {
        name: "Mystery and thrillers",
        slug: "mystery-and-thrillers",
    },
    {
        name: "Romance",
        slug: "romance",
    },
    {
        name: "Science fiction",
        slug: "science-fiction",
    },
];

// Normalize genre names so small differences in spelling
// or punctuation do not prevent a movie from matching.
const normalizeGenre = (value = "") =>
    String(value)
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]/g, "");

// Alternative names that may be used in your database.
const genreAliases = {
    "action-and-adventure": ["action", "adventure"],
    "mystery-and-thrillers": ["mystery", "thriller", "thrillers"],
    "science-fiction": ["sci-fi", "scifi"],
    kids: ["family", "children"],
};

const getMovieGenres = (movie) => {
    if (Array.isArray(movie.genres)) {
        return movie.genres
            .map((genre) =>
                typeof genre === "string"
                    ? genre
                    : genre?.name || ""
            )
            .filter(Boolean);
    }

    if (movie.genre) {
        if (typeof movie.genre === "string") {
            return [movie.genre];
        }

        if (movie.genre.name) {
            return [movie.genre.name];
        }
    }

    return [];
};

const movieMatchesGenre = (movie, selectedGenre) => {
    const movieGenres = getMovieGenres(movie).map(normalizeGenre);

    const selectedName = normalizeGenre(selectedGenre.name);
    const selectedSlug = normalizeGenre(selectedGenre.slug);

    const aliases = (
        genreAliases[selectedGenre.slug] || []
    ).map(normalizeGenre);

    return movieGenres.some((movieGenre) => {
        return (
            movieGenre === selectedName ||
            movieGenre === selectedSlug ||
            aliases.includes(movieGenre)
        );
    });
};

function Genres() {
    const { movies, isLoading: loading, error, retry } = useMovies();
    const [selectedGenre, setSelectedGenre] = useState(null);

    // Get movies belonging to the selected genre.
    const filteredMovies = useMemo(() => {
        if (!selectedGenre) return [];

        return movies.filter((movie) =>
            movieMatchesGenre(movie, selectedGenre)
        );
    }, [movies, selectedGenre]);

    // Genres with movies come first, each with a few of its posters.
    const genreList = useMemo(
        () =>
            genres
                .map((genre) => ({
                    ...genre,
                    movies: movies.filter((movie) => movieMatchesGenre(movie, genre)),
                }))
                .sort((a, b) => b.movies.length - a.movies.length),
        [movies]
    );

    const handleGenreClick = (genre) => {
        setSelectedGenre(genre);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const handleBackToGenres = () => {
        setSelectedGenre(null);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    return (
        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 pb-16 pt-24 text-white sm:px-6 lg:px-12 lg:pt-28">

            {/* PAGE HEADING */}
            {selectedGenre ? (
                <>
                    <button
                        type="button"
                        onClick={handleBackToGenres}
                        className="mb-4 inline-flex items-center gap-2 py-2 font-medium text-gray-300 hover:text-white"
                    >
                        <ArrowLeft size={17} />
                        All genres
                    </button>

                    <PageHeader
                        title={selectedGenre.name}
                        subtitle={
                            loading || error
                                ? undefined
                                : `${filteredMovies.length} ${filteredMovies.length === 1 ? "movie" : "movies"}`
                        }
                    />
                </>
            ) : (
                <PageHeader
                    title="Browse by genre"
                />
            )}

            {/* LOADING */}
            {loading && (
                <>
                    <GenresSkeleton />
                    <SlowNotice className="mt-6" />
                </>
            )}

            {/* ERROR */}
            {error && <LoadError message={error} onRetry={retry} />}

            {/* GENRE GRID */}
            {!loading && !error && !selectedGenre && (
                <section
                    aria-label="Movie genres"
                    className="grid gap-3 md:grid-cols-2 lg:gap-4"
                >
                    {genreList.map((genre) => (
                        <button
                            key={genre.slug}
                            type="button"
                            onClick={() => handleGenreClick(genre)}
                            className="flex h-32 items-center justify-between gap-4 overflow-hidden rounded bg-crown-surface pl-5 text-left hover:bg-crown-raised sm:h-36"
                        >
                            <span className="min-w-0">
                                <span className="block font-display text-3xl font-bold leading-none sm:text-4xl">
                                    {genre.name}
                                </span>
                                <span className="mt-2 block text-crown-muted">
                                    {genre.movies.length === 0
                                        ? "No movies yet"
                                        : `${genre.movies.length} ${genre.movies.length === 1 ? "movie" : "movies"}`}
                                </span>
                            </span>

                            <span className="flex h-full shrink-0" aria-hidden="true">
                                {genre.movies.slice(0, 3).map((movie, index) => (
                                    <span
                                        key={movie._id || movie.id}
                                        className={`aspect-[2/3] h-full ${index > 0 ? "hidden sm:block" : ""}`}
                                    >
                                        <Artwork src={getPosterSmall(movie)} fallbackSrc={getMoviePoster(movie)} blur={movie.posterBlur} title={movie.title} alt="" showTitle={false} />
                                    </span>
                                ))}
                            </span>
                        </button>
                    ))}
                </section>
            )}

            {/* SELECTED GENRE MOVIES */}
            {!loading && !error && selectedGenre && (
                <section>
                    {filteredMovies.length > 0 ? (
                        <MovieGrid movies={filteredMovies} />
                    ) : (
                        <EmptyState
                            title="No movies here yet"
                            message={`Nothing has been added to ${selectedGenre.name}. Go back to pick another genre.`}
                        />
                    )}
                </section>
            )}
        </main>
    );
}

export default Genres;
