import EmptyState from "../components/EmptyState";
import LoadError from "../components/LoadError";
import MovieGrid from "../components/MovieGrid";
import PageHeader from "../components/PageHeader";
import { GridSkeleton, SlowNotice } from "../components/Skeletons";
import useMovies from "../hooks/useMovies";
import useWatchlist from "../hooks/useWatchlist";

function MyList() {
    const { isSaved, isReady, count } = useWatchlist();
    const { movies, isLoading, error, retry } = useMovies();

    const saved = movies.filter((movie) => isSaved(movie));
    const isWaiting = isLoading || !isReady;

    return (
        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 pb-16 pt-24 sm:px-6 lg:px-12 lg:pt-28">
            <PageHeader
                title="My List"
                subtitle={count ? `${count} saved ${count === 1 ? "movie" : "movies"}` : "Movies you save appear here."}
            />

            {error ? (
                <LoadError message={error} onRetry={retry} />
            ) : isWaiting ? (
                <>
                    <GridSkeleton />
                    <SlowNotice className="mt-6" />
                </>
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
