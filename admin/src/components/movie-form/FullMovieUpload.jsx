import { useRef } from "react";
import { Film, UploadCloud } from "lucide-react";

const MAX_MOVIE_SIZE = 4.5 * 1024 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["mp4", "webm", "mov"];
const ALLOWED_MIME_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

// Returns an error message, or "" if the file is acceptable.
const validateMovieFile = (file) => {
    const extension = file.name.split(".").pop().toLowerCase();

    const validType =
        ALLOWED_EXTENSIONS.includes(extension) &&
        (!file.type || ALLOWED_MIME_TYPES.includes(file.type));

    if (!validType) return "Full movie must be an MP4, WebM or MOV video.";
    if (file.size > MAX_MOVIE_SIZE) return "Full movie must be smaller than 4.5GB.";

    return "";
};

// Picker and progress display for the full-length movie file, which is
// stored in the private bucket and only playable by subscribers.
function FullMovieUpload({
    file,
    uploading = false,
    progress = 0,
    disabled = false,
    onSelect,
    onRemove,
    onError,
}) {
    const inputRef = useRef(null);

    const handleChange = (e) => {
        const selected = e.target.files?.[0];
        if (!selected) return;

        const problem = validateMovieFile(selected);

        if (problem) {
            onError(problem);
            e.target.value = "";
            return;
        }

        onError("");
        onSelect(selected);
    };

    const handleRemove = () => {
        if (inputRef.current) inputRef.current.value = "";
        onRemove();
    };

    return (
        <div className="rounded-lg border border-crown-coral/30 bg-crown-ink p-4 sm:p-5 space-y-4">
            <div>
                <h3 className="text-white font-semibold flex items-center gap-2">
                    <Film size={18} className="text-crown-coral" />
                    Full Movie Video
                </h3>

                <p className="text-gray-400 text-xs mt-1">
                    Upload the complete movie. It will be stored
                    privately and only available to subscribed users.
                </p>
            </div>

            <input
                ref={inputRef}
                type="file"
                accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
                onChange={handleChange}
                className="hidden"
            />

            <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-crown-raised border border-crown-line text-gray-300 hover:text-white hover:border-crown-coral disabled:opacity-50 transition"
            >
                <UploadCloud size={17} />
                Choose Full Movie
            </button>

            {file && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0 text-sm text-crown-coral-hi">
                        <Film size={16} className="shrink-0" />
                        <span className="truncate">{file.name}</span>
                    </div>

                    <button
                        type="button"
                        disabled={disabled}
                        onClick={handleRemove}
                        className="text-xs text-red-400 hover:text-red-300 disabled:opacity-50"
                    >
                        Remove video
                    </button>
                </div>
            )}

            {uploading && (
                <div className="space-y-2">
                    <div className="flex justify-between text-xs text-gray-300">
                        <span>Uploading full movie...</span>
                        <span>{progress}%</span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-crown-line overflow-hidden">
                        <div
                            className="h-full rounded-full bg-crown-coral transition-all duration-300"
                            style={{ width: `${progress}%` }}
                        />
                    </div>

                    <p className="text-xs text-gray-500">
                        Please keep this page open until the upload finishes.
                    </p>
                </div>
            )}

            <p className="text-xs text-gray-500">
                Supported formats: MP4, WebM and MOV. Maximum size: 4.5GB.
            </p>

            {!file && (
                <p className="text-xs text-crown-ice">
                    You can save the movie details now and upload the full movie later.
                </p>
            )}
        </div>
    );
}

export default FullMovieUpload;
