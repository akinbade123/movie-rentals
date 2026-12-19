import { useEffect, useState } from "react";

import EmptyState from "../components/EmptyState";
import MovieGrid from "../components/MovieGrid";
import PageHeader from "../components/PageHeader";
import useWatchlist from "../hooks/useWatchlist";
import { getMovies } from "../services/api";

function MyList() {
    const { isSaved, count } = useWatchlist();
    const [movies, setMovies] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        getMovies()
            .then((data) => {
                if (active) setMovies(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                if (active) setError("We couldn't load your list. Please try again.");
            });

        return () => {
            active = false;
        };
    }, []);

    const saved = (movies || []).filter((movie) => isSaved(movie));

    return (
        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 pb-16 pt-24 sm:px-6 lg:px-10 lg:pt-28">
            <PageHeader
                eyebrow="Your collection"
                title="My List"
                subtitle={count ? `${count} saved ${count === 1 ? "movie" : "movies"}` : "Movies you save appear here."}
            />

            {error ? (
                <EmptyState title="Something went wrong" message={error} />
            ) : movies === null ? (
                <p className="text-sm text-gray-400">Loading your list…</p>
            ) : saved.length === 0 ? (
                <EmptyState
                    title="Your list is empty"
                    message="Tap the + on any movie to save it here for later."
                    actionLabel="Find something to watch"
                    actionTo="/"
                />
            ) : (
                <MovieGrid movies={saved} />
            )}
        </main>
    );
}

export default MyList;
