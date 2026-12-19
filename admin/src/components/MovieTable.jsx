import {
  Edit,
  Eye,
  Star,
  Trash2,
  Film,
  CalendarDays,
  Globe2,
} from "lucide-react";

import { mediaUrl } from "../config";
import Artwork from "./brand/Artwork";

function MovieTable({
  movies = [],
  onViewMovie,
  onEditMovie,
  onDeleteMovie,
}) {
  const getPosterUrl = mediaUrl;

  const formatRating = (rating) => {
    const value = Number(rating);
    return Number.isFinite(value) ? value.toFixed(1) : "N/A";
  };

  const ActionButton = ({
    onClick,
    icon: Icon,
    children,
    variant = "default",
    title,
  }) => {
    const styles = {
      view:
        "border border-white/10 bg-white/[0.04] text-gray-300 hover:border-white/20 hover:bg-white/[0.09] hover:text-white",
      edit:
        "border border-white/10 bg-white/[0.04] text-gray-300 hover:border-white/20 hover:bg-white/[0.09] hover:text-white",
      delete:
        "border border-red-400/20 bg-red-400/[0.06] text-red-400 hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-300",
      default:
        "border border-crown-line bg-crown-raised text-gray-300 hover:text-white",
    };

    return (
      <button
        type="button"
        title={title}
        onClick={onClick}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-400/40 ${styles[variant]}`}
      >
        <Icon size={14} className="shrink-0" />
        <span>{children}</span>
      </button>
    );
  };

  if (movies.length === 0) {
    return (
      <div className="overflow-hidden rounded-md border border-crown-line bg-crown-surface">
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-md border border-crown-line bg-crown-raised">
            <Film size={28} className="text-cyan-400" />
          </div>

          <h3 className="text-base font-semibold text-white">
            No movies found
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-gray-400">
            Your movie collection will appear here when movies are available.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-md border border-crown-line bg-crown-surface">

      {/* Desktop, Tablet & iPad table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-187.5 text-left">
          <thead className="border-b border-crown-line bg-crown-raised/80">
            <tr className="text-xs font-semibold text-gray-500">
              <th className="px-4 py-4 sm:px-5">Movie</th>
              <th className="px-3 py-4 sm:px-4">Director</th>
              <th className="px-3 py-4 sm:px-4">Year</th>
              <th className="px-3 py-4 sm:px-4">Rating</th>
              <th className="px-3 py-4 sm:px-4">Language</th>
              <th className="px-4 py-4 sm:px-5 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-crown-line/70">
            {movies.map((movie) => (
              <tr
                key={movie._id}
                className="group transition-colors duration-200 hover:bg-crown-raised/60"
              >
                {/* Movie information */}
                <td className="px-4 py-4 sm:px-5">
                  <div className="flex min-w-47.5 items-center gap-3">
                    <div className="relative h-17 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-crown-raised">
                      <Artwork
                        src={getPosterUrl(movie.poster)}
                        title={movie.title}
                        showTitle={false}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className="max-w-50 truncate text-sm font-semibold text-gray-100 "
                        title={movie.title}
                      >
                        {movie.title || "Untitled movie"}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {movie.isFeatured && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-crown-ice/20 bg-crown-ice/10 px-1.5 py-0.5 text-xs font-semibold text-crown-ice">
                            <Star size={10} className="fill-crown-ice" />
                            Featured
                          </span>
                        )}

                        {(movie.genres || []).slice(0, 2).map((genre) => (
                          <span
                            key={genre._id || genre.name}
                            className="text-xs text-gray-400"
                          >
                            {genre.name || "Genre"}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Director */}
                <td className="px-3 py-4 sm:px-4">
                  <span
                    className="block max-w-30 truncate text-sm text-gray-400"
                    title={movie.director || ""}
                  >
                    {movie.director || "—"}
                  </span>
                </td>

                {/* Release year */}
                <td className="px-3 py-4 sm:px-4">
                  <span className="inline-flex items-center gap-1.5 text-sm text-gray-300">
                    {movie.releaseYear || "—"}
                  </span>
                </td>

                {/* Rating */}
                <td className="px-3 py-4 sm:px-4">
                  <span className="text-sm text-gray-300">{formatRating(movie.rating)}</span>
                </td>

                {/* Language */}
                <td className="px-3 py-4 sm:px-4">
                  <span className="inline-flex max-w-25 items-center gap-1.5 truncate text-sm text-gray-400">
                    <span className="truncate">{movie.language || "—"}</span>
                  </span>
                </td>

                {/* Actions */}
                <td className="px-4 py-4 sm:px-5">
                  <div className="flex items-center justify-end gap-1.5">
                    <ActionButton
                      icon={Eye}
                      variant="view"
                      title={`View ${movie.title || "movie"}`}
                      onClick={() => onViewMovie?.(movie)}
                    >
                      View
                    </ActionButton>

                    <ActionButton
                      icon={Edit}
                      variant="edit"
                      title={`Edit ${movie.title || "movie"}`}
                      onClick={() => onEditMovie?.(movie)}
                    >
                      Edit
                    </ActionButton>

                    {onDeleteMovie && (
                      <button
                        type="button"
                        title={`Delete ${movie.title || "movie"}`}
                        onClick={() => onDeleteMovie(movie)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-gray-500 transition hover:border-red-400/20 hover:bg-red-500/10 hover:text-red-400 focus:outline-none focus:ring-2 focus:ring-red-400/40"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Responsive Mobile Phone Movie Cards */}
      <div className="divide-y divide-crown-line/70 md:hidden">
        {movies.map((movie) => (
          <article
            key={movie._id}
            className="p-3.5 transition-colors hover:bg-crown-raised/40 sm:p-4"
          >
            <div className="flex items-start gap-3">
              {/* Poster */}
              <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-crown-raised">
                <Artwork
                  src={getPosterUrl(movie.poster)}
                  title={movie.title}
                  showTitle={false}
                />
              </div>

              {/* Details */}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-1.5">
                  <h3 className="line-clamp-1 text-sm font-semibold text-white">
                    {movie.title || "Untitled movie"}
                  </h3>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded border border-crown-ice/20 bg-crown-ice/10 px-1.5 py-0.5 text-xs font-semibold text-crown-ice">
                    <Star size={10} className="fill-crown-ice" />
                    {formatRating(movie.rating)}
                  </span>
                </div>

                <p className="mt-0.5 truncate text-xs text-gray-400">
                  {movie.director ? `Dir: ${movie.director}` : "Director unknown"}
                </p>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={11} className="text-gray-500" />
                    {movie.releaseYear || "N/A"}
                  </span>

                  <span>•</span>

                  <span className="inline-flex items-center gap-1">
                    <Globe2 size={11} className="text-gray-500" />
                    {movie.language || "N/A"}
                  </span>
                </div>

                {movie.isFeatured && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded border border-crown-ice/20 bg-crown-ice/10 px-1.5 py-0.5 text-xs font-medium text-crown-ice">
                    <Star size={9} className="fill-crown-ice" />
                    Featured
                  </span>
                )}
              </div>
            </div>

            {/* Genres */}
            {(movie.genres || []).length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1">
                {movie.genres.slice(0, 3).map((genre) => (
                  <span
                    key={genre._id || genre.name}
                    className="rounded border border-cyan-400/10 bg-cyan-400/[0.07] px-1.5 py-0.5 text-xs text-cyan-200/80"
                  >
                    {genre.name || "Genre"}
                  </span>
                ))}

                {movie.genres.length > 3 && (
                  <span className="px-1 py-0.5 text-xs text-gray-500">
                    +{movie.genres.length - 3}
                  </span>
                )}
              </div>
            )}

            {/* Mobile Action Buttons Bar */}
            <div className="mt-3 flex items-center gap-2 border-t border-crown-line/60 pt-2.5">
              <button
                type="button"
                title={`View ${movie.title || "movie"}`}
                onClick={() => onViewMovie?.(movie)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-cyan-400/25 bg-cyan-400/10 py-2 text-xs font-semibold text-cyan-300 transition active:bg-cyan-400/20"
              >
                <Eye size={14} />
                <span>View</span>
              </button>

              <button
                type="button"
                title={`Edit ${movie.title || "movie"}`}
                onClick={() => onEditMovie?.(movie)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/4 py-2 text-xs font-semibold text-gray-300 transition active:bg-white/9 active:text-white"
              >
                <Edit size={14} />
                <span>Edit</span>
              </button>

              {onDeleteMovie && (
                <button
                  type="button"
                  title={`Delete ${movie.title || "movie"}`}
                  onClick={() => onDeleteMovie(movie)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-400/20 bg-red-400/6 text-red-400 transition active:bg-red-500/15"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default MovieTable;