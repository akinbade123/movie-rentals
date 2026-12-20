
import { useEffect, useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import Artwork from "../components/brand/Artwork";
import EmptyState from "../components/EmptyState";
import MovieGrid from "../components/MovieGrid";
import PageHeader from "../components/PageHeader";
import LoadError from "../components/LoadError";
import { GenresSkeleton, SlowNotice } from "../components/Skeletons";
import useMovies from "../hooks/useMovies";
import { GENRES, movieMatchesGenre } from "../utils/genres";
import { getMoviePoster, getPosterSmall } from "../utils/movie";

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

    // Genres with movies come first, each with a few of its posters.
    const genreList = useMemo(
        () =>
            GENRES
                .map((genre) => ({
                    ...genre,
                    movies: movies.filter((movie) => movieMatchesGenre(movie, genre)),
                }))
                .sort((a, b) => b.movies.length - a.movies.length),
        [movies]
    );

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
                            onClick={() => setSearchParams({ genre: genre.slug })}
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
