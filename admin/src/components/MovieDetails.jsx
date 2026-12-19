import { useState } from "react";
import { X, Star, CalendarDays, Globe2, Clapperboard, Play, Video } from "lucide-react";
import api from "../services/api";
import { mediaUrl } from "../config";
import Artwork from "./brand/Artwork";

function MovieDetails({ movie, onClose, onFeaturedToggle, savingMovieId }) {
  const [playingMode, setPlayingMode] = useState(null); // null | 'trailer' | 'full'
  const [fullMovieUrl, setFullMovieUrl] = useState("");
  const [loadingWatch, setLoadingWatch] = useState(false);
  const [watchError, setWatchError] = useState("");

  if (!movie) return null;

  const getPosterUrl = mediaUrl;
  const getTrailerUrl = mediaUrl;

  const handleWatchFullMovie = async () => {
    try {
      setLoadingWatch(true);
      setWatchError("");
      const res = await api.get(`/movies/${movie._id}/watch`);

      setFullMovieUrl(res.data.movieUrl);
      setPlayingMode("full");
    } catch (err) {
      console.error("Failed to load full movie stream:", err);
      setWatchError(err.response?.data?.message || "Failed to load full movie stream.");
    } finally {
      setLoadingWatch(false);
    }
  };

  const isSaving = savingMovieId === movie._id;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#3d2f24] bg-[#1d160f] p-4 sm:p-6 shadow-2xl text-white scrollbar-thin">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 sm:right-4 sm:top-4 rounded-lg bg-[#2a2018] p-2 text-gray-400 hover:text-white transition z-10"
          aria-label="Close modal"
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 border-b border-[#3d2f24] pb-3 sm:pb-4 mb-4 sm:mb-6 pr-10">
          <Clapperboard size={22} className="text-[#f5b81c] shrink-0" />
          <h3 className="text-lg sm:text-xl font-bold truncate">
            {playingMode === "trailer"
              ? "Official Trailer"
              : playingMode === "full"
                ? "Full Movie Playback"
                : "Movie Details"}
          </h3>
        </div>

        {/* Trailer Video Player */}
        {playingMode === "trailer" && movie.trailerUrl ? (
          <div className="space-y-4">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black border border-[#3d2f24]">
              <video
                src={getTrailerUrl(movie.trailerUrl)}
                controls
                autoPlay
                className="h-full w-full object-contain"
              >
                Your browser does not support HTML5 video playback.
              </video>
            </div>
            <button
              type="button"
              onClick={() => setPlayingMode(null)}
              className="w-full rounded-lg bg-[#2a2018] py-2.5 text-xs font-semibold text-gray-300 hover:bg-[#3d2f24] hover:text-white transition"
            >
              Back to Movie Details
            </button>
          </div>
        ) : playingMode === "full" && fullMovieUrl ? (
          /* Full Movie Video Player */
          <div className="space-y-4">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black border border-[#3d2f24]">
              <video
                src={fullMovieUrl}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-contain"
              >
                Your browser does not support HTML5 video playback.
              </video>
            </div>
            <button
              type="button"
              onClick={() => setPlayingMode(null)}
              className="w-full rounded-lg bg-[#2a2018] py-2.5 text-xs font-semibold text-gray-300 hover:bg-[#3d2f24] hover:text-white transition"
            >
              Back to Movie Details
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            {/* Poster */}
            <div className="mx-auto w-32 sm:w-full aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-[#2a2018] shrink-0">
              <Artwork src={getPosterUrl(movie.poster)} title={movie.title} />
            </div>

            {/* Metadata */}
            <div className="sm:col-span-2 space-y-3 sm:space-y-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">{movie.title}</h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1">
                  Directed by <span className="text-gray-200">{movie.director || "Unknown"}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-gray-300">
                <span className="flex items-center gap-1 bg-[#2a2018] px-2.5 py-1 rounded-md border border-[#3d2f24]">
                  <CalendarDays size={13} className="text-[#f5b81c]" />
                  {movie.releaseYear || "N/A"}
                </span>

                <span className="flex items-center gap-1 bg-[#2a2018] px-2.5 py-1 rounded-md border border-[#3d2f24]">
                  <Globe2 size={13} className="text-[#f5b81c]" />
                  {movie.language || "N/A"}
                </span>

                <span className="flex items-center gap-1 bg-amber-400/10 text-amber-300 px-2.5 py-1 rounded-md border border-amber-400/20 font-semibold">
                  <Star size={13} className="fill-amber-300" />
                  {movie.rating ? Number(movie.rating).toFixed(1) : "N/A"}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2.5">
                {movie.trailerUrl && (
                  <button
                    type="button"
                    onClick={() => setPlayingMode("trailer")}
                    className="flex items-center gap-2 rounded-lg bg-[#f5b81c] px-4 py-2 text-xs font-semibold text-crown-ink hover:bg-[#e0a10f] transition shadow-md shadow-[#f5b81c]/20"
                  >
                    <Play size={14} className="fill-white" />
                    Watch Trailer
                  </button>
                )}

                {movie.hasFullMovie && (
                  <button
                    type="button"
                    disabled={loadingWatch}
                    onClick={handleWatchFullMovie}
                    className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition shadow-md shadow-emerald-600/20 disabled:opacity-50"
                  >
                    <Video size={14} />
                    {loadingWatch ? "Generating Stream..." : "Play Full Movie"}
                  </button>
                )}
              </div>

              {watchError && (
                <p className="text-red-400 text-xs bg-red-950/40 border border-red-900/40 p-2 rounded">
                  {watchError}
                </p>
              )}

              {!movie.hasFullMovie && (
                <p className="text-[11px] text-amber-400/80 italic">
                  Full movie file not uploaded yet.
                </p>
              )}

              {movie.description && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                    Overview
                  </h4>
                  <p className="text-xs sm:text-sm text-gray-300 leading-relaxed max-h-24 overflow-y-auto">
                    {movie.description}
                  </p>
                </div>
              )}

              {/* Quick Hero Slider Management Box */}
              <div className="rounded-xl border border-[#3d2f24] bg-[#0d0907] p-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Star
                      size={16}
                      className={movie.isFeatured ? "text-amber-400 fill-amber-400 shrink-0" : "text-gray-500 shrink-0"}
                    />
                    <div>
                      <p className="text-xs font-semibold text-white">
                        {movie.isFeatured ? "Featured in Hero" : "Not Featured"}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {movie.isFeatured
                          ? `Priority: #${movie.featuredOrder ?? 0}`
                          : "Pin to homepage hero."}
                      </p>
                    </div>
                  </div>

                  {onFeaturedToggle && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onFeaturedToggle(movie)}
                      className={`w-full sm:w-auto rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${movie.isFeatured
                          ? "bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20"
                          : "bg-[#f5b81c] text-crown-ink hover:bg-[#e0a10f]"
                        }`}
                    >
                      {isSaving
                        ? "Saving..."
                        : movie.isFeatured
                          ? "Remove"
                          : "Add to Hero"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MovieDetails;