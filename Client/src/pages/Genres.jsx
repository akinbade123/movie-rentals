
import { useEffect, useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import EmptyState from "../components/EmptyState";
import MovieGrid from "../components/MovieGrid";
import PageHeader from "../components/PageHeader";
import LoadError from "../components/LoadError";
import { GridSkeleton, SlowNotice } from "../components/Skeletons";
import useMovies from "../hooks/useMovies";
import { GENRES, movieMatchesGenre } from "../utils/genres";

function Genres() {
    const { movies, isLoading: loading, error, retry } = useMovies();
    // The chosen genre is in the address, so links and the Back button work.
    const [searchParams, setSearchParams] = useSearchParams();
    const slug = searchParams.get("genre");
    const selectedGenre = GENRES.find((genre) => genre.slug === slug) || null;

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [slug]);

    // Get movies belonging to the selected genre.
    const filteredMovies = useMemo(() => {
        if (!selectedGenre) return [];

        return movies.filter((movie) =>
            movieMatchesGenre(movie, selectedGenre)
        );
    }, [movies, selectedGenre]);

    return (
        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 pb-16 pt-32 text-white sm:px-6 lg:px-12 lg:pt-28">

            {/* PAGE HEADING */}
            {selectedGenre ? (
                <>
                    <button
                        type="button"
                        onClick={() => setSearchParams({})}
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

            {/* GENRE CARDS */}
            {!selectedGenre && (
                <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
                    {GENRES.map((genre) => (
                        <li key={genre.slug}>
                            <Link
                                to={`/genres?genre=${genre.slug}`}
                                style={{ "--glow": genre.glow }}
                                className="group relative flex h-28 items-center overflow-hidden rounded-lg bg-crown-surface px-3 min-[360px]:px-4 sm:h-36 lg:h-42"
                            >
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 bg-[radial-gradient(circle_at_25%_90%,var(--glow),transparent_70%)] opacity-60 transition-opacity duration-200 group-hover:opacity-100"
                                />
                                <span className="relative min-w-0 text-base font-bold min-[360px]:text-lg leading-snug text-white sm:text-xl lg:text-2xl">
                                    {genre.name}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            {/* LOADING */}
            {selectedGenre && loading && (
                <>
                    <GridSkeleton />
                    <SlowNotice className="mt-6" />
                </>
            )}

            {/* ERROR */}
            {selectedGenre && error && <LoadError message={error} onRetry={retry} />}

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
