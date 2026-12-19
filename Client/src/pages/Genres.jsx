
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Film } from "lucide-react";

import MovieGrid from "../components/MovieGrid";
import PageHeader from "../components/PageHeader";
import { getMovies } from "../services/api";

const genres = [
    {
        name: "Action and adventure",
        slug: "action-and-adventure",
        background:
            "bg-linear-to-br from-[#c0392b] via-[#8e2a1d] to-[#3a120c]",
    },
    {
        name: "Comedy",
        slug: "comedy",
        background:
            "bg-linear-to-br from-[#f5b81c] via-[#d18a0c] to-[#5c3810]",
    },
    {
        name: "Documentary",
        slug: "documentary",
        background:
            "bg-linear-to-br from-[#2f9e6b] via-[#1d5e44] to-[#0b2a1e]",
    },
    {
        name: "Drama",
        slug: "drama",
        background:
            "bg-linear-to-br from-[#7b2d5c] via-[#4d1c3a] to-[#1f0b18]",
    },
    {
        name: "Fantasy",
        slug: "fantasy",
        background:
            "bg-linear-to-br from-[#6c4bd1] via-[#3f2a85] to-[#160f30]",
    },
    {
        name: "Horror",
        slug: "horror",
        background:
            "bg-linear-to-br from-[#5a1010] via-[#2a0808] to-[#0d0404]",
    },
    {
        name: "Kids",
        slug: "kids",
        background:
            "bg-linear-to-br from-[#ff8a3d] via-[#e0603e] to-[#5c2412]",
    },
    {
        name: "Mystery and thrillers",
        slug: "mystery-and-thrillers",
        background:
            "bg-linear-to-br from-[#1f4e79] via-[#163552] to-[#0a1626]",
    },
    {
        name: "Romance",
        slug: "romance",
        background:
            "bg-linear-to-br from-[#e0607e] via-[#a33a57] to-[#3d1020]",
    },
    {
        name: "Science fiction",
        slug: "science-fiction",
        background:
            "bg-linear-to-br from-[#1aa6a6] via-[#106b6b] to-[#062828]",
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
    const [movies, setMovies] = useState([]);
    const [selectedGenre, setSelectedGenre] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Load movies from your backend.
    useEffect(() => {
        let cancelled = false;

        const loadMovies = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await getMovies();

                const movieList = Array.isArray(response)
                    ? response
                    : response?.movies ||
                    response?.data?.movies ||
                    response?.data ||
                    [];

                if (!Array.isArray(movieList)) {
                    throw new Error("Unable to load movies.");
                }

                if (!cancelled) {
                    setMovies(movieList);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load movies. Please try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadMovies();

        return () => {
            cancelled = true;
        };
    }, []);

    // Get movies belonging to the selected genre.
    const filteredMovies = useMemo(() => {
        if (!selectedGenre) return [];

        return movies.filter((movie) =>
            movieMatchesGenre(movie, selectedGenre)
        );
    }, [movies, selectedGenre]);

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
        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 pb-16 pt-24 text-white sm:px-6 lg:px-10 lg:pt-28">

            {/* PAGE HEADING */}
            {selectedGenre ? (
                <>
                    <button
                        type="button"
                        onClick={handleBackToGenres}
                        className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-gray-300 transition hover:border-crown-gold/60 hover:text-white"
                    >
                        <ArrowLeft size={17} />
                        All genres
                    </button>

                    <PageHeader
                        eyebrow="Genre"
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
                    eyebrow="Browse"
                    title="Find your next favourite"
                    subtitle="Pick a genre to explore African and world cinema on CrownMovie."
                />
            )}

            {/* LOADING */}
            {loading && (
                <div className="flex min-h-[250px] items-center justify-center">
                    <div className="text-center">
                        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-gray-700 border-t-sky-400" />

                        <p className="mt-4 text-sm text-gray-400">
                            Loading movies...
                        </p>
                    </div>
                </div>
            )}

            {/* ERROR */}
            {!loading && error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-5">
                    <p className="text-sm text-red-300">{error}</p>
                </div>
            )}

            {/* GENRE GRID */}
            {!loading && !error && !selectedGenre && (
                <section
                    aria-label="Movie genres"
                    className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:gap-6 xl:grid-cols-4"
                >
                    {genres.map((genre) => (
                        <button
                            key={genre.slug}
                            type="button"
                            onClick={() => handleGenreClick(genre)}
                            className={`group relative flex min-h-[130px] items-end overflow-hidden rounded-2xl border border-white/10 p-5 text-left shadow-lg shadow-black/40 transition duration-300 hover:-translate-y-1 hover:border-white/30 sm:min-h-[150px] lg:min-h-[170px] ${genre.background}`}
                        >
                            <span className="adire-pattern absolute inset-0 opacity-60" aria-hidden="true" />
                            <span className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10 blur-sm transition group-hover:scale-125" aria-hidden="true" />
                            <span className="relative flex w-full items-center justify-between gap-3">
                                <h3 className="font-display text-lg font-bold leading-snug drop-shadow sm:text-xl">
                                    {genre.name}
                                </h3>
                                <ArrowRight
                                    size={20}
                                    className="shrink-0 opacity-70 transition group-hover:translate-x-1 group-hover:opacity-100"
                                />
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
                        <div className="flex min-h-[250px] flex-col items-center justify-center rounded-3xl border border-crown-line bg-crown-surface/60 px-5 text-center">
                            <Film
                                size={40}
                                className="text-gray-500"
                            />

                            <h2 className="mt-4 text-lg font-semibold">
                                No movies found
                            </h2>

                            <p className="mt-2 max-w-md text-sm leading-6 text-gray-400">
                                There are currently no movies under{" "}
                                {selectedGenre.name}. Movies added to
                                this genre will appear here.
                            </p>

                            <button
                                type="button"
                                onClick={handleBackToGenres}
                                className="mt-5 rounded-full bg-crown-gold px-6 py-2.5 text-sm font-bold text-crown-ink transition hover:bg-crown-gold-hi"
                            >
                                Browse other genres
                            </button>
                        </div>
                    )}
                </section>
            )}
        </main>
    );
}

export default Genres;
