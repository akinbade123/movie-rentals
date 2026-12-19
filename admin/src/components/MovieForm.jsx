
import { useEffect, useRef, useState } from "react";
import {
    ImagePlus,
    Film,
    X,
    UploadCloud,
} from "lucide-react";

import api from "../services/api";
import { mediaUrl } from "../config";
import GenreMultiSelect from "./movie-form/GenreMultiSelect";
import FullMovieUpload from "./movie-form/FullMovieUpload";

const MAX_POSTER_SIZE = 5 * 1024 * 1024;
const MAX_TRAILER_SIZE = 100 * 1024 * 1024;

function MovieForm({
    movie,
    onCancel,
    onMovieAdded,
    onMovieUpdated,
}) {
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        genres: [],
        director: "",
        releaseYear: "",
        duration: "",
        rating: "",
        language: "",
    });

    const [genres, setGenres] = useState([]);

    // Poster
    const [poster, setPoster] = useState(null);
    const [posterPreview, setPosterPreview] = useState("");

    // Trailer
    const [trailer, setTrailer] = useState(null);
    const [trailerFileName, setTrailerFileName] = useState("");

    // Full movie
    const [fullMovie, setFullMovie] = useState(null);
    const [uploadingMovie, setUploadingMovie] = useState(false);
    const [movieUploadProgress, setMovieUploadProgress] = useState(0);

    // General
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    // If a new movie is created but its video upload fails,
    // keep its ID so the next submission updates that movie.
    const [createdMovieId, setCreatedMovieId] = useState("");

    const posterInputRef = useRef(null);
    const trailerInputRef = useRef(null);

    const isEditing = Boolean(movie);
    const hasSavedMovie = Boolean(movie || createdMovieId);

    useEffect(() => {
        const getGenres = async () => {
            try {
                const response = await api.get("/genres");
                setGenres(response.data);
            } catch {
                setError("Unable to load genres.");
            }
        };

        getGenres();
    }, []);

    useEffect(() => {
        setCreatedMovieId("");

        if (!movie) {
            setFormData({
                title: "",
                description: "",
                genres: [],
                director: "",
                releaseYear: "",
                duration: "",
                rating: "",
                language: "",
            });

            setPoster(null);
            setPosterPreview("");
            setTrailer(null);
            setTrailerFileName("");
            setFullMovie(null);
            setMovieUploadProgress(0);
            setError("");

            return;
        }

        setFormData({
            title: movie.title || "",
            description: movie.description || "",
            genres:
                movie.genres?.map((genre) =>
                    typeof genre === "object" ? genre._id : genre
                ) || [],
            director: movie.director || "",
            releaseYear: movie.releaseYear || "",
            duration: movie.duration || "",
            rating: movie.rating || "",
            language: movie.language || "",
        });

        setPoster(null);
        setTrailer(null);
        setFullMovie(null);
        setMovieUploadProgress(0);

        setTrailerFileName(
            movie.trailerUrl ? "Existing trailer available" : ""
        );

        setError("");

        if (movie.poster) {
            setPosterPreview(mediaUrl(movie.poster));
        } else {
            setPosterPreview("");
        }
    }, [movie]);

    useEffect(() => {
        return () => {
            if (posterPreview?.startsWith("blob:")) {
                URL.revokeObjectURL(posterPreview);
            }
        };
    }, [posterPreview]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((currentData) => ({
            ...currentData,
            [name]: value,
        }));
    };

    // Poster upload validation
    const handlePosterChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Only JPEG, PNG and WebP images are allowed.");
            e.target.value = "";
            return;
        }

        if (file.size > MAX_POSTER_SIZE) {
            setError("Poster image must be smaller than 5MB.");
            e.target.value = "";
            return;
        }

        setError("");
        setPoster(file);
        setPosterPreview(URL.createObjectURL(file));
    };

    // Trailer upload validation
    const handleTrailerChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("video/")) {
            setError("Only video files are allowed for trailers.");
            e.target.value = "";
            return;
        }

        if (file.size > MAX_TRAILER_SIZE) {
            setError("Trailer video must be smaller than 100MB.");
            e.target.value = "";
            return;
        }

        setError("");
        setTrailer(file);
        setTrailerFileName(file.name);
    };

    // Save movie information and upload the full movie separately
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setIsSubmitting(true);
        setMovieUploadProgress(0);

        let savedMovie = null;
        let createdNow = false;
        let movieAddedNotified = false;

        try {
            // First request: save movie details, poster and trailer
            const movieData = new FormData();

            movieData.append("title", formData.title.trim());
            movieData.append(
                "description",
                formData.description.trim()
            );

            formData.genres.forEach((genreId) => {
                movieData.append("genres", genreId);
            });

            movieData.append("director", formData.director.trim());
            movieData.append("releaseYear", formData.releaseYear);
            movieData.append("duration", formData.duration);
            movieData.append("rating", formData.rating);
            movieData.append("language", formData.language.trim());

            if (poster) {
                movieData.append("poster", poster);
            }

            if (trailer) {
                movieData.append("trailer", trailer);
            }

            const existingMovieId =
                movie?._id || createdMovieId;

            let response;

            if (existingMovieId) {
                response = await api.put(
                    `/movies/${existingMovieId}`,
                    movieData
                );
            } else {
                response = await api.post(
                    "/movies",
                    movieData
                );

                createdNow = true;
            }

            savedMovie = response.data?.movie || response.data;

            const movieId =
                savedMovie?._id ||
                savedMovie?.id ||
                existingMovieId;

            if (!movieId) {
                throw new Error(
                    "Movie was saved, but its ID could not be found."
                );
            }

            // Keep the new ID so a failed video upload can be retried.
            if (createdNow) {
                setCreatedMovieId(movieId);
            }

            // Second request: upload full movie to private R2 bucket
            if (fullMovie) {
                setUploadingMovie(true);

                const fullMovieData = new FormData();

                fullMovieData.append("movie", fullMovie);

                const uploadResponse = await api.put(
                    `/movies/${movieId}/movie`,
                    fullMovieData,
                    {
                        onUploadProgress: (progressEvent) => {
                            if (progressEvent.total) {
                                const progress = Math.round(
                                    (progressEvent.loaded * 100) /
                                    progressEvent.total
                                );

                                setMovieUploadProgress(progress);
                            }
                        },
                    }
                );

                savedMovie =
                    uploadResponse.data?.movie ||
                    uploadResponse.data ||
                    savedMovie;
            }

            // Notify parent after successful save and upload.
            if (createdNow) {
                onMovieAdded?.(savedMovie);
                movieAddedNotified = true;
            } else {
                onMovieUpdated?.(savedMovie);
            }

            onCancel();
        } catch (err) {
            // If creation succeeded but video upload failed,
            // still add the saved movie to the admin movie list.
            if (createdNow && savedMovie && !movieAddedNotified) {
                onMovieAdded?.(savedMovie);
            }

            setError(
                typeof err.response?.data === "string"
                    ? err.response.data
                    : err.response?.data?.message ||
                    err.message ||
                    `Something went wrong while ${hasSavedMovie || isEditing
                        ? "updating"
                        : "adding"
                    } the movie.`
            );
        } finally {
            setIsSubmitting(false);
            setUploadingMovie(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6"
            onClick={onCancel}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-crown-surface border border-crown-line rounded-lg"
            >
                {/* Header */}
                <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 sm:px-6 py-4 bg-crown-surface border-b border-crown-line">
                    <div className="min-w-0">
                        <h2 className="text-lg sm:text-xl font-semibold text-white">
                            {hasSavedMovie ? "Edit Movie" : "Add Movie"}
                        </h2>

                        <p className="text-gray-500 text-sm mt-1">
                            {hasSavedMovie
                                ? "Update movie information and video."
                                : "Add a new movie to your library."}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isSubmitting}
                        className="flex items-center justify-center w-9 h-9 rounded-md text-gray-400 hover:text-white hover:bg-crown-raised transition shrink-0 disabled:opacity-50"
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    <div className="p-5 sm:p-6 space-y-6">

                        {/* Error */}
                        {error && (
                            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3">
                                <p className="text-sm text-red-400 break-words">
                                    {error}
                                </p>
                            </div>
                        )}

                        {/* Basic Information */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                            <div>
                                <label className="block text-sm text-gray-300 mb-2">
                                    Movie Title
                                </label>

                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    required
                                    placeholder="Enter movie title"
                                    className="w-full rounded-md bg-crown-ink border border-crown-line px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-300 mb-2">
                                    Director
                                </label>

                                <input
                                    type="text"
                                    name="director"
                                    value={formData.director}
                                    onChange={handleChange}
                                    required
                                    placeholder="Enter director"
                                    className="w-full rounded-md bg-crown-ink border border-crown-line px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-300 mb-2">
                                    Release Year
                                </label>

                                <input
                                    type="number"
                                    name="releaseYear"
                                    value={formData.releaseYear}
                                    onChange={handleChange}
                                    required
                                    placeholder="2026"
                                    className="w-full rounded-md bg-crown-ink border border-crown-line px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-300 mb-2">
                                    Duration
                                </label>

                                <input
                                    type="number"
                                    name="duration"
                                    value={formData.duration}
                                    onChange={handleChange}
                                    required
                                    placeholder="Minutes"
                                    className="w-full rounded-md bg-crown-ink border border-crown-line px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-300 mb-2">
                                    Rating
                                </label>

                                <input
                                    type="number"
                                    name="rating"
                                    value={formData.rating}
                                    onChange={handleChange}
                                    min="0"
                                    max="10"
                                    step="0.1"
                                    required
                                    placeholder="8.5"
                                    className="w-full rounded-md bg-crown-ink border border-crown-line px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-300 mb-2">
                                    Language
                                </label>

                                <input
                                    type="text"
                                    name="language"
                                    value={formData.language}
                                    onChange={handleChange}
                                    required
                                    placeholder="English"
                                    className="w-full rounded-md bg-crown-ink border border-crown-line px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral"
                                />
                            </div>
                        </div>

                        {/* Description */}
                        <div>
                            <label className="block text-sm text-gray-300 mb-2">
                                Description
                            </label>

                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                required
                                rows={5}
                                placeholder="Enter movie description"
                                className="w-full rounded-md bg-crown-ink border border-crown-line px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral resize-none"
                            />
                        </div>

                        <GenreMultiSelect
                            genres={genres}
                            selectedIds={formData.genres}
                            onChange={(ids) =>
                                setFormData((currentData) => ({
                                    ...currentData,
                                    genres: ids,
                                }))
                            }
                        />

                        {/* Poster and Trailer */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                            {/* Poster */}
                            <div>
                                <label className="block text-sm text-gray-300 mb-2">
                                    Poster Image
                                </label>

                                <input
                                    ref={posterInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handlePosterChange}
                                    className="hidden"
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        posterInputRef.current?.click()
                                    }
                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-crown-raised border border-crown-line text-gray-300 hover:text-white hover:border-crown-coral transition"
                                >
                                    <ImagePlus size={16} />
                                    Choose Poster
                                </button>

                                {posterPreview && (
                                    <div className="mt-4 w-32">
                                        <img
                                            src={posterPreview}
                                            alt="Poster preview"
                                            className="w-32 h-44 object-cover rounded-md border border-crown-line"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Trailer */}
                            <div>
                                <label className="block text-sm text-gray-300 mb-2">
                                    Movie Trailer Video
                                </label>

                                <input
                                    ref={trailerInputRef}
                                    type="file"
                                    accept="video/*"
                                    onChange={handleTrailerChange}
                                    className="hidden"
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        trailerInputRef.current?.click()
                                    }
                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-crown-raised border border-crown-line text-gray-300 hover:text-white hover:border-crown-coral transition"
                                >
                                    <UploadCloud size={16} />
                                    Choose Trailer
                                </button>

                                {trailerFileName && (
                                    <div className="mt-3 flex items-center gap-2 text-xs text-crown-coral-hi">
                                        <Film size={14} />
                                        <span className="truncate max-w-[220px]">
                                            {trailerFileName}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <FullMovieUpload
                            file={fullMovie}
                            uploading={uploadingMovie}
                            progress={movieUploadProgress}
                            disabled={isSubmitting}
                            onSelect={(file) => {
                                setFullMovie(file);
                                setMovieUploadProgress(0);
                            }}
                            onRemove={() => {
                                setFullMovie(null);
                                setMovieUploadProgress(0);
                            }}
                            onError={setError}
                        />
                    </div>

                    {/* Footer */}
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-5 sm:px-6 py-4 border-t border-crown-line">

                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={isSubmitting}
                            className="w-full sm:w-auto px-5 py-2.5 rounded-md border border-crown-line text-gray-400 hover:text-white hover:border-crown-line disabled:opacity-50 transition"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full sm:w-auto px-5 py-2.5 rounded-md bg-crown-coral text-crown-ink hover:bg-crown-coral-hi disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />

                                    <span>
                                        {uploadingMovie
                                            ? `Uploading ${movieUploadProgress}%`
                                            : "Saving..."}
                                    </span>
                                </>
                            ) : (
                                hasSavedMovie
                                    ? "Update Movie"
                                    : "Add Movie"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default MovieForm;
