
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

import Hero from "../components/Hero";
import MovieRow from "../components/MovieRow";
import LoadError from "../components/LoadError";
import { RowSkeleton, SlowNotice } from "../components/Skeletons";
import useMovies from "../hooks/useMovies";
import useWatchlist from "../hooks/useWatchlist";

const GENRES = [
    { title: "Action and adventure", keywords: ["action", "adventure"] },
    { title: "Comedy", keywords: ["comedy"] },
    { title: "Documentary", keywords: ["documentary"] },
    { title: "Drama", keywords: ["drama"] },
    { title: "Fantasy", keywords: ["fantasy"] },
    { title: "Horror", keywords: ["horror"] },
    { title: "Kids", keywords: ["kids", "kid", "children", "child"] },
    { title: "Mystery and thrillers", keywords: ["mystery", "thriller"] },
    { title: "Romance", keywords: ["romance", "romantic"] },
    {
        title: "Science fiction",
        keywords: ["science fiction", "sci-fi", "scifi"],
    },
];

// Movie ID
const getMovieKey = (movie) =>
    String(
        movie?._id ||
        movie?.id ||
        movie?.slug ||
        movie?.title ||
        ""
    );

// Extract genre names
function getGenres(movie) {
    const result = [];

    const collect = (value) => {
        if (Array.isArray(value)) {
            value.forEach(collect);
        } else if (typeof value === "string") {
            result.push(
                value.toLowerCase().replace(/[_-]+/g, " ").trim()
            );
        } else if (value && typeof value === "object") {
            collect(value.name || value.title || "");
        }
    };

    collect(movie.genre);
    collect(movie.genres);
    collect(movie.tags);
    collect(movie.category);
    collect(movie.categories);

    return result;
}

function Home() {
    const navigate = useNavigate();

    const { movies, isLoading, error, retry } = useMovies();
    const { isSaved, toggle: toggleWatchlist } = useWatchlist();

    // Movies the admin chose for the slider, in their chosen order.
    const featured = useMemo(
        () =>
            movies
                .filter((movie) => movie.isFeatured && movie.title)
                .sort((a, b) => (a.featuredOrder || 0) - (b.featuredOrder || 0))
                .slice(0, 10),
        [movies]
    );

    // Open movie details
    const openDetails = (movie) => {
        const key = getMovieKey(movie);

        if (key) {
            navigate(`/movies/${encodeURIComponent(key)}`);
        }
    };

    return (
        <div className="min-h-screen overflow-x-hidden bg-crown-ink text-white">

            <main>
                {/* HERO */}

                {!error && <Hero
                    key={featured.map(getMovieKey).join()}
                    movies={featured}
                    isLoading={isLoading}
                    onAddToWatchlist={toggleWatchlist}
                    onOpenDetails={openDetails}
                    isSavedToWatchlist={isSaved}
                />}

                {/* MOVIE ROWS */}

                <div className="mx-auto max-w-[1600px] py-8">

                    {/* LOADING */}

                    {isLoading && (
                        <>
                            <SlowNotice className="px-4 sm:px-6 lg:px-12" />
                            <RowSkeleton />
                            <RowSkeleton />
                        </>
                    )}

                    {/* ERROR */}

                    {error && (
                        <LoadError
                            message={error}
                            onRetry={retry}
                            className="px-4 py-28 sm:px-6 lg:px-12"
                        />
                    )}

                    {/* EMPTY MOVIES */}

                    {!isLoading && !error && movies.length === 0 && (
                        <div className="px-4 py-10 text-center text-gray-400">
                            No movies available yet.
                        </div>
                    )}

                    {/* ALL MOVIES */}

                    {!isLoading && movies.length > 0 && (
                        <MovieRow
                            title="All movies"
                            movies={movies}
                        />
                    )}

                    {/* GENRE ROWS */}

                    {!isLoading && movies.length > 0 &&
                        GENRES.map((genre) => {
                            const filtered = movies.filter((movie) => {
                                const names = getGenres(movie);

                                return names.some((name) =>
                                    genre.keywords.some((keyword) =>
                                        name === keyword ||
                                        name.includes(keyword)
                                    )
                                );
                            });

                            if (filtered.length === 0) return null;

                            return (
                                <MovieRow
                                    key={genre.title}
                                    title={genre.title}
                                    movies={filtered}
                                />
                            );
                        })
                    }

                </div>
            </main>
        </div>
    );
}

export default Home;
