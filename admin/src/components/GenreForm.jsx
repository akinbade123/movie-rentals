
import { useEffect, useState } from "react";
import { X } from "lucide-react";

import api from "../services/api";

function GenreForm({
  genre,
  onCancel,
  onGenreAdded,
  onGenreUpdated,
}) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = Boolean(genre);

  useEffect(() => {
    if (genre) {
      setFormData({
        name: genre.name || "",
        description: genre.description || "",
      });
    } else {
      setFormData({
        name: "",
        description: "",
      });
    }

    setError("");
  }, [genre]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const genreData = {
      name: formData.name.trim(),
      description: formData.description.trim(),
    };

    if (!genreData.name) {
      setError("Genre name is required.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (isEditing) {
        // Correct URL: no spaces.
        const response = await api.put(
          `/genres/${genre._id}`,
          genreData
        );

        onGenreUpdated(response.data);
      } else {
        const response = await api.post(
          "/genres",
          genreData
        );

        onGenreAdded(response.data);
      }

      onCancel();
    } catch (error) {
      const responseData = error.response?.data;

      const errorMessage =
        typeof responseData === "string"
          ? responseData
          : responseData?.message ||
          responseData?.error ||
          `Something went wrong while ${isEditing ? "updating" : "adding"
          } the genre.`;

      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-lg border border-crown-line bg-crown-surface"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-crown-line px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {isEditing ? "Edit Genre" : "Add Genre"}
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {isEditing
                ? "Update genre information"
                : "Add a new genre to your platform"}
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="flex h-9 w-9 items-center justify-center rounded-md text-gray-400 transition hover:bg-crown-raised hover:text-white disabled:opacity-50"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-5 p-5 sm:p-6">
            {error && (
              <div
                role="alert"
                className="rounded-md border border-red-500/30 bg-red-500/10 p-3"
              >
                <p className="text-sm text-red-400">
                  {error}
                </p>
              </div>
            )}

            {/* Genre Name */}
            <div>
              <label
                htmlFor="genre-name"
                className="mb-2 block text-sm text-gray-300"
              >
                Genre Name
              </label>

              <input
                id="genre-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter genre name"
                required
                minLength={3}
                maxLength={100}
                disabled={isSubmitting}
                className="h-11 w-full rounded-md border border-crown-line bg-crown-raised px-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-crown-coral disabled:opacity-60"
              />
            </div>

            {/* Genre Description */}
            <div>
              <label
                htmlFor="genre-description"
                className="mb-2 block text-sm text-gray-300"
              >
                Description
                <span className="ml-2 text-xs text-gray-500">
                  (Optional)
                </span>
              </label>

              <textarea
                id="genre-description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                maxLength={500}
                placeholder="Enter genre description"
                disabled={isSubmitting}
                className="w-full resize-none rounded-md border border-crown-line bg-crown-raised px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-crown-coral disabled:opacity-60"
              />

              <p className="mt-1 text-right text-xs text-gray-500">
                {formData.description.length}/500
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-crown-line px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="w-full rounded-md border border-crown-line px-5 py-2.5 text-sm font-medium text-gray-300 transition hover:bg-crown-raised hover:text-white disabled:opacity-50 sm:w-auto"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-md bg-crown-coral px-5 py-2.5 text-sm font-medium text-crown-ink transition hover:bg-crown-coral-hi disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSubmitting
                ? "Saving..."
                : isEditing
                  ? "Update Genre"
                  : "Add Genre"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default GenreForm;
