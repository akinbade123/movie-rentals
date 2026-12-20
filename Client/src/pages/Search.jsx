import { useSearchParams } from "react-router-dom";

import EmptyState from "../components/EmptyState";
import LoadError from "../components/LoadError";
import MovieGrid from "../components/MovieGrid";
import PageHeader from "../components/PageHeader";
import { GridSkeleton, SlowNotice } from "../components/Skeletons";
import useMovies from "../hooks/useMovies";
import { searchMovies } from "../utils/movie";

function Search() {
    const [searchParams] = useSearchParams();
    const query = (searchParams.get("q") || "").trim();

    const { movies, isLoading, error, retry } = useMovies();
    const results = searchMovies(movies, query);

    return (
        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 pb-16 pt-32 sm:px-6 lg:px-12 lg:pt-28">
            <PageHeader
                title={query ? `Results for “${query}”` : "Search CrownMovie"}
                subtitle={!isLoading && query && !error ? `${results.length} ${results.length === 1 ? "movie" : "movies"} found` : undefined}
            />

            {!query ? (
                <EmptyState title="What would you like to watch?" message="Use the search icon at the top to find a movie by title, genre or director." />
            ) : isLoading ? (
                <>
                    <GridSkeleton />
                    <SlowNotice className="mt-6" />
                </>
            ) : error ? (
                <LoadError message={error} onRetry={retry} />
            ) : results.length === 0 ? (
                <EmptyState
                    title="No movies found"
                    message="Try a different title, genre or director, or browse by genre."
                    actionLabel="Browse genres"
                    actionTo="/genres"
                />
            ) : (
                <MovieGrid movies={results} />
            )}
        </main>
    );
}

export default Search;
