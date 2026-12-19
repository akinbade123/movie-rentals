import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";

// Popup asking a signed-out visitor to sign in or create an account
// before subscribing. Remembers the movie so they can return to it.
function AuthPromptModal({ movie, onClose }) {
    const navigate = useNavigate();

    return (
        <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-md rounded-xl border border-white/10 bg-[#1d160f] p-6 shadow-2xl sm:p-8"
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

                <div className="mb-6 text-center">
                    <h2 className="text-2xl font-bold text-white">
                        Join CrownMovie
                    </h2>

                    <p className="mt-3 text-sm leading-6 text-gray-400">
                        Sign in to your account or create a new
                        account to subscribe and enjoy movies
                        on CrownMovie.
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
                    className="w-full rounded-lg bg-[#f5b81c] px-5 py-3 font-bold text-crown-ink transition hover:bg-[#d99a0b]"
                >
                    Sign In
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
                    className="mt-3 w-full rounded-lg border border-white/30 px-5 py-3 font-semibold text-white transition hover:bg-white/10"
                >
                    Create Account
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
