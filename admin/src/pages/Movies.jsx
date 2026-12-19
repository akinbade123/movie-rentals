import { useEffect, useState } from "react";
import { Plus, Star, Save, X } from "lucide-react";

import Topbar from "../components/Topbar";
import MovieSearch from "../components/MovieSearch";
import MovieTable from "../components/MovieTable";
import MovieForm from "../components/MovieForm";
import MovieDetails from "../components/MovieDetails";

import api from "../services/api";
import { mediaUrl } from "../config";
import Artwork from "../components/brand/Artwork";

function Movies({ setIsOpen }) {
  const [movies, setMovies] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [editingMovie, setEditingMovie] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [savingMovieId, setSavingMovieId] = useState(null);
  const [deletingMovieId, setDeletingMovieId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const getMovies = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/movies", {
          params: { search },
        });

        if (!cancelled) {
          setMovies(Array.isArray(response.data) ? response.data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            typeof err.response?.data === "string"
              ? err.response.data
              : "Unable to load movies. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    getMovies();

    return () => {
      cancelled = true;
    };
  }, [search]);

  const updateMovieInState = (updatedMovie) => {
    setMovies((currentMovies) =>
      currentMovies.map((movie) =>
        movie._id === updatedMovie._id
          ? { ...movie, ...updatedMovie }
          : movie
      )
    );

    setSelectedMovie((currentMovie) =>
      currentMovie?._id === updatedMovie._id
        ? { ...currentMovie, ...updatedMovie }
        : currentMovie
    );
  };

  const handleMovieAdded = (movie) => {
    setMovies((currentMovies) => [
      movie,
      ...currentMovies.filter((item) => item._id !== movie._id),
    ]);

    setSuccess("Movie added successfully.");
    setError("");
    setShowForm(false);
    setEditingMovie(null);
  };

  const handleMovieUpdated = (updatedMovie) => {
    updateMovieInState(updatedMovie);

    setSuccess("Movie updated successfully.");
    setError("");
    setShowForm(false);
    setEditingMovie(null);
  };

  // Delete a movie using the existing backend endpoint.
  const handleDeleteMovie = async (movie) => {
    if (!movie?._id || deletingMovieId) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${
movie.title || "this movie"
      }"? This action cannot be undone.`
    );

if (!confirmed) {
  return;
}

setDeletingMovieId(movie._id);
setError("");
setSuccess("");

try {
  await api.delete(`/movies/${movie._id}`);

  setMovies((currentMovies) =>
    currentMovies.filter((item) => item._id !== movie._id)
  );

  setSelectedMovie((currentMovie) =>
    currentMovie?._id === movie._id ? null : currentMovie
  );

  setEditingMovie((currentMovie) =>
    currentMovie?._id === movie._id ? null : currentMovie
  );

  setSuccess(`"${movie.title || "Movie"}" was deleted successfully.`);
} catch (err) {
  setError(
    typeof err.response?.data === "string"
      ? err.response.data
      : err.response?.data?.message ||
      "Unable to delete the movie. Please try again."
  );
} finally {
  setDeletingMovieId(null);
}
  };

const handleViewMovie = (movie) => setSelectedMovie(movie);

const handleCloseMovie = () => setSelectedMovie(null);

const handleAddMovie = () => {
  setEditingMovie(null);
  setShowForm(true);
  setError("");
  setSuccess("");
};

const handleEditMovie = (movie) => {
  setSelectedMovie(null);
  setEditingMovie(movie);
  setShowForm(true);
  setError("");
  setSuccess("");
};

const handleCancelForm = () => {
  setShowForm(false);
  setEditingMovie(null);
};

// Toggle Hero Featured Status.
const handleFeaturedToggle = async (
  movie,
  targetStatus,
  customOrder
) => {
  const isFeatured =
    targetStatus !== undefined ? targetStatus : !movie.isFeatured;

  const featuredOrder =
    customOrder !== undefined
      ? customOrder
      : Number(movie.featuredOrder ?? 0);

  const featuredCount = movies.filter(
    (item) => item.isFeatured
  ).length;

  if (isFeatured && !movie.isFeatured && featuredCount >= 10) {
    setError("You can feature a maximum of 10 movies.");
    return;
  }

  setSavingMovieId(movie._id);
  setError("");
  setSuccess("");

  try {
    const response = await api.put(
      `/movies/${movie._id}/featured`,
      {
        isFeatured,
        featuredOrder,
      }
    );

    updateMovieInState(response.data);

    setSuccess(
      isFeatured
        ? `"${movie.title}" was added to the Hero slider.`
        : `"${movie.title}" was removed from the Hero slider.`
    );
  } catch (err) {
    setError(
      typeof err.response?.data === "string"
        ? err.response.data
        : err.response?.data?.message ||
        "Unable to update the featured movie. Please try again."
    );
  } finally {
    setSavingMovieId(null);
  }
};

const handleSaveOrder = async (movie) => {
  const order = Number(movie.featuredOrder);

  if (
    movie.featuredOrder === "" ||
    !Number.isInteger(order) ||
    order < 0
  ) {
    setError("Featured order must be a non-negative whole number.");
    return;
  }

  setSavingMovieId(movie._id);
  setError("");
  setSuccess("");

  try {
    const response = await api.put(
      `/movies/${movie._id}/featured`,
      {
        isFeatured: true,
        featuredOrder: order,
      }
    );

    updateMovieInState(response.data);

    setSuccess(`Display order saved for "${movie.title}".`);
  } catch (err) {
    setError(
      typeof err.response?.data === "string"
        ? err.response.data
        : err.response?.data?.message ||
        "Unable to save the display order. Please try again."
    );
  } finally {
    setSavingMovieId(null);
  }
};

const handleOrderChange = (movieId, value) => {
  setMovies((currentMovies) =>
    currentMovies.map((movie) =>
      movie._id === movieId
        ? {
          ...movie,
          featuredOrder: value === "" ? "" : Number(value),
        }
        : movie
    )
  );
};

const featuredMovies = movies
  .filter((movie) => movie.isFeatured)
  .sort(
    (a, b) =>
      (Number(a.featuredOrder) || 0) -
      (Number(b.featuredOrder) || 0)
  );

const featuredCount = featuredMovies.length;

return (
  <main className="min-h-screen w-full min-w-0 overflow-x-hidden bg-crown-ink p-3 text-white sm:p-5 lg:p-8">
    <Topbar setIsOpen={setIsOpen} />

    <section className="mt-5 min-w-0 space-y-6 sm:mt-6">
      {/* Page heading */}
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-4xl font-extrabold leading-none sm:text-5xl">
            Movies
          </h2>
        </div>

        <button
          type="button"
          onClick={handleAddMovie}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-crown-coral px-5 py-3 text-sm font-semibold text-crown-ink transition hover:bg-crown-coral-hi sm:w-auto"
        >
          <Plus size={18} />
          Add movie
        </button>
      </div>

      {/* Error and success messages */}
      {error && (
        <div
          role="alert"
          className="break-words rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 sm:p-4"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="break-words rounded-lg border border-crown-ice/30 bg-crown-ice/10 p-3 text-sm text-crown-ice sm:p-4"
        >
          {success}
        </div>
      )}

      {/* Add and edit form */}
      {showForm && (
        <div className="min-w-0 rounded-md border border-crown-line bg-crown-surface p-3 sm:p-6">
          <MovieForm
            movie={editingMovie}
            onCancel={handleCancelForm}
            onMovieAdded={handleMovieAdded}
            onMovieUpdated={handleMovieUpdated}
          />
        </div>
      )}

      {/* Homepage Hero Slider Organizer */}
      <section className="min-w-0 rounded-md border border-crown-line bg-crown-surface p-3 sm:p-5 lg:p-6">
        <div className="mb-5 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-white">
              Featured on the home page
            </h3>

            <p className="mt-1 text-sm text-gray-400">
              Lower numbers are shown first.
            </p>
          </div>

          <span
            className={`text-sm ${featuredCount >= 10 ? "text-red-300" : "text-gray-300"}`}
          >
            {featuredCount} of 10 places used
          </span>
        </div>

        {featuredMovies.length === 0 ? (
          <div className="rounded-lg border border-dashed border-crown-line bg-crown-ink/50 p-6 text-center sm:p-8">
            <Star
              size={28}
              className="mx-auto mb-2 text-gray-600"
            />

            <p className="text-sm font-medium text-gray-300">
              No featured movies yet.
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Use View details on a movie below to feature it.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {featuredMovies.map((movie) => (
              <div
                key={movie._id}
                className="flex min-w-0 flex-col justify-between rounded-lg border border-crown-line bg-crown-ink p-3 transition hover:border-crown-coral/40"
              >
                <div className="min-w-0">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-crown-coral/20 text-xs font-bold text-crown-coral">
                        #{movie.featuredOrder ?? 0}
                      </span>

                      <h4 className="truncate text-xs font-semibold text-white">
                        {movie.title}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleFeaturedToggle(movie, false)
                      }
                      disabled={
                        savingMovieId === movie._id ||
                        deletingMovieId === movie._id
                      }
                      className="shrink-0 text-gray-500 transition hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                      title="Remove from slider"
                      aria-label={`Remove ${movie.title} from slider`}
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <div className="relative mb-2 aspect-[2/3] w-full overflow-hidden rounded bg-crown-raised">
                    <Artwork src={mediaUrl(movie.poster)} title={movie.title} />
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-2 border-t border-crown-line/50 pt-2">
                  <label
                    htmlFor={`featured-order-${movie._id}`}
                    className="shrink-0 text-xs text-gray-400"
                  >
                    Order:
                  </label>

                  <input
                    id={`featured-order-${movie._id}`}
                    type="number"
                    min="0"
                    value={movie.featuredOrder ?? 0}
                    disabled={
                      savingMovieId === movie._id ||
                      deletingMovieId === movie._id
                    }
                    onChange={(e) =>
                      handleOrderChange(movie._id, e.target.value)
                    }
                    className="w-14 min-w-0 rounded border border-crown-line bg-crown-surface px-1.5 py-1.5 text-center text-xs text-white outline-none focus:border-crown-coral disabled:opacity-50"
                  />

                  <button
                    type="button"
                    disabled={
                      savingMovieId === movie._id ||
                      deletingMovieId === movie._id
                    }
                    onClick={() => handleSaveOrder(movie)}
                    className="flex min-w-0 flex-1 items-center justify-center gap-1 rounded bg-crown-surface py-1.5 text-xs font-medium text-gray-300 transition hover:bg-crown-line hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Save size={11} />

                    <span>
                      {savingMovieId === movie._id
                        ? "Saving..."
                        : "Save"}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Movie Library */}
      <section className="min-w-0 space-y-4 pt-2">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold">
              All movies ({movies.length})
            </h3>
          </div>

          <div className="w-full min-w-0 sm:max-w-xs">
            <MovieSearch
              search={search}
              setSearch={setSearch}
            />
          </div>
        </div>

        <div className="min-w-0 overflow-hidden rounded-md border border-crown-line bg-crown-surface">
          {loading ? (
            <div className="p-8 text-center text-sm text-gray-400">
              Loading movies...
            </div>
          ) : (
            <MovieTable
              movies={movies}
              onViewMovie={handleViewMovie}
              onEditMovie={handleEditMovie}
              onDeleteMovie={handleDeleteMovie}
            />
          )}
        </div>

        {deletingMovieId && (
          <p role="status" className="text-xs text-gray-400">
            Deleting movie. Please wait...
          </p>
        )}
      </section>
    </section>

    {/* Movie Details Modal */}
    {selectedMovie && (
      <MovieDetails
        movie={selectedMovie}
        onClose={handleCloseMovie}
        onFeaturedToggle={handleFeaturedToggle}
        savingMovieId={savingMovieId}
      />
    )}
  </main>
);
}

export default Movies;