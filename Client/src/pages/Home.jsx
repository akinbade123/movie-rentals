
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Hero from "../components/Hero";
import MovieRow from "../components/MovieRow";
import { getMovies } from "../services/api";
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

// Extract movies from different API response formats
function extractMovies(response) {
    let data = response?.data ?? response;

    for (let i = 0; i < 5; i++) {
        if (Array.isArray(data)) return data;

        if (!data || typeof data !== "object") return [];

        if (Array.isArray(data.movies)) return data.movies;
        if (Array.isArray(data.results)) return data.results;
        if (Array.isArray(data.data)) return data.data;

        data = data.data;
    }

    return [];
}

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

    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const { isSaved, toggle: toggleWatchlist } = useWatchlist();

    // Fetch movies from backend
    useEffect(() => {
        let active = true;

        async function loadMovies() {
            try {
                setLoading(true);
                setError("");

                const response = await getMovies();

                const list = extractMovies(response);

                if (active) {
                    setMovies(list);
                }
            } catch (err) {
                console.error("Could not load movies:", err);

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load movies. Please try again."
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        }

        loadMovies();

        return () => {
            active = false;
        };
    }, []);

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

                <Hero
                    onAddToWatchlist={toggleWatchlist}
                    onOpenDetails={openDetails}
                    isSavedToWatchlist={isSaved}
                />

                {/* MOVIE ROWS */}

                <div className="mx-auto max-w-[1600px] py-8">

                    {/* LOADING */}

                    {loading && (
                        <div className="px-4 py-10 text-center text-sm text-gray-400">
                            Loading movies...
                        </div>
                    )}

                    {/* ERROR */}

                    {!loading && error && (
                        <div className="px-4 py-10 text-center text-red-300">
                            {error}
                        </div>
                    )}

                    {/* EMPTY MOVIES */}

                    {!loading && !error && movies.length === 0 && (
                        <div className="px-4 py-10 text-center text-gray-400">
                            No movies available yet.
                        </div>
                    )}

                    {/* ALL MOVIES */}

                    {!loading && movies.length > 0 && (
                        <MovieRow
                            title="All movies"
                            movies={movies}
                        />
                    )}

                    {/* GENRE ROWS */}

                    {!loading && movies.length > 0 &&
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
