import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import EmptyState from "../components/EmptyState";
import MovieGrid from "../components/MovieGrid";
import PageHeader from "../components/PageHeader";
import { getMovies } from "../services/api";

function Search() {
    const [searchParams] = useSearchParams();
    const query = (searchParams.get("q") || "").trim();

    const [result, setResult] = useState({ query: null, movies: [], error: "" });

    useEffect(() => {
        if (!query) return;

        let active = true;

        getMovies({ search: query })
            .then((data) => {
                if (active) setResult({ query, movies: Array.isArray(data) ? data : [], error: "" });
            })
            .catch(() => {
                if (active) setResult({ query, movies: [], error: "Search is unavailable right now. Please try again." });
            });

        return () => {
            active = false;
        };
    }, [query]);

    const loading = Boolean(query) && result.query !== query;

    return (
        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 pb-16 pt-24 sm:px-6 lg:px-10 lg:pt-28">
            <PageHeader
                eyebrow="Search"
                title={query ? `Results for “${query}”` : "Search CrownMovie"}
                subtitle={!loading && query && !result.error ? `${result.movies.length} ${result.movies.length === 1 ? "movie" : "movies"} found` : undefined}
            />

            {!query ? (
                <EmptyState title="What would you like to watch?" message="Use the search icon at the top to find a movie by its title." />
            ) : loading ? (
                <p className="text-sm text-gray-400">Searching…</p>
            ) : result.error ? (
                <EmptyState title="Something went wrong" message={result.error} />
            ) : result.movies.length === 0 ? (
                <EmptyState
                    title="No movies found"
                    message="Try a different title, or browse by genre."
                    actionLabel="Browse genres"
                    actionTo="/genres"
                />
            ) : (
                <MovieGrid movies={result.movies} />
            )}
        </main>
    );
}

export default Search;
