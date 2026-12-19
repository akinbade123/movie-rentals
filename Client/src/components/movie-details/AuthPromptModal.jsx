import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";

// Popup asking a signed-out visitor to sign in or create an account
// before subscribing. Remembers the movie so they can return to it.
function AuthPromptModal({ movie, onClose }) {
    const navigate = useNavigate();

    return (
        <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 px-4"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-md rounded-md bg-crown-surface p-6 sm:p-8"
                onClick={(event) => event.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close popup"
                    className="absolute right-4 top-4 rounded-full p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
                >
                    <X size={20} />
                </button>

                <div className="mb-6 pr-8">
                    <h2 className="text-2xl font-bold text-white">
                        Sign in to subscribe
                    </h2>

                    <p className="mt-3 text-sm leading-6 text-gray-400">
                        You need an account before you can buy a pass and watch this movie.
                    </p>
                </div>

                {/* SIGN IN */}
                <button
                    type="button"
                    onClick={() => {
                        sessionStorage.setItem(
                            "pendingMovieId",
                            String(movie?._id || movie?.id)
                        );

                        navigate("/signin", {
                            state: {
                                from: `/movies/${movie?._id || movie?.id}`,
                            },
                        });
                    }}
                    className="w-full rounded-md bg-crown-coral px-5 py-3 font-bold text-crown-ink transition hover:bg-crown-coral-hi"
                >
                    Sign in
                </button>

                {/* CREATE ACCOUNT */}
                <button
                    type="button"
                    onClick={() => {
                        sessionStorage.setItem(
                            "pendingMovieId",
                            String(movie?._id || movie?.id)
                        );

                        navigate("/join", {
                            state: {
                                from: `/movies/${movie?._id || movie?.id}`,
                            },
                        });
                    }}
                    className="mt-3 w-full rounded-md bg-crown-raised px-5 py-3 font-semibold text-white hover:bg-crown-line"
                >
                    Create account
                </button>

                <button
                    type="button"
                    onClick={onClose}
                    className="mt-5 w-full text-sm text-gray-400 hover:text-white"
                >
                    Cancel
                </button>
            </div>
        </div>
    );
}

export default AuthPromptModal;
