import { useState } from "react";
import { Lock, Mail } from "lucide-react";

import { login } from "../services/api";
import Logo from "../components/brand/Logo";

function Login({ setIsLoggedIn }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const token = await login(email, password);

            localStorage.setItem("token", token);
            setIsLoggedIn(true);
        } catch (err) {
            const serverMessage = err.response?.data;
            setError(
                typeof serverMessage === "string" && serverMessage
                    ? serverMessage
                    : err.message || "Login failed. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="relative min-h-screen overflow-hidden bg-[#0d0907] flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
            <div className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-crown-gold/15 blur-3xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-48 -right-40 h-[560px] w-[560px] rounded-full bg-crown-clay/15 blur-3xl" aria-hidden="true" />

            <div className="relative w-full max-w-sm sm:max-w-md">

                <div className="text-center mb-6 sm:mb-8">
                    <h1>
                        <Logo size="lg" />
                    </h1>

                    <p className="text-gray-500 text-xs sm:text-sm mt-3">
                        Movie management
                    </p>
                </div>

                <form
                    onSubmit={handleLogin}
                    className="overflow-hidden bg-[#1d160f]/90 border border-[#3d2f24] rounded-2xl shadow-2xl shadow-black/60 backdrop-blur"
                >
                    <div className="kente-stripe h-1 w-full" aria-hidden="true" />
                    <div className="p-5 sm:p-7 lg:p-8">
                    <div className="mb-6">
                        <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                            Admin Login
                        </h2>

                        <p className="text-gray-400 text-xs sm:text-sm mt-2 leading-5">
                            Sign in to manage your movie platform.
                        </p>
                    </div>

                    <div className="mb-5">
                        <label className="block text-sm text-gray-300 mb-2">
                            Email
                        </label>

                        <div className="relative">
                            <Mail
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                            />

                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email"
                                className="w-full h-12 bg-[#2a2018] border border-[#3d2f24] rounded-md py-3 pl-10 pr-4 text-sm sm:text-base text-white placeholder-gray-500 outline-none focus:border-[#f5b81c] transition"
                            />
                        </div>
                    </div>

                    <div className="mb-6">
                        <label className="block text-sm text-gray-300 mb-2">
                            Password
                        </label>

                        <div className="relative">
                            <Lock
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                            />

                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                className="w-full h-12 bg-[#2a2018] border border-[#3d2f24] rounded-md py-3 pl-10 pr-4 text-sm sm:text-base text-white placeholder-gray-500 outline-none focus:border-[#f5b81c] transition"
                            />
                        </div>
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300"
                        >
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full h-12 bg-[#f5b81c] hover:bg-[#e0a10f] active:bg-[#d18a0c] disabled:opacity-60 disabled:cursor-not-allowed text-crown-ink text-sm sm:text-base font-bold rounded-full shadow-lg shadow-crown-gold/20 transition"
                    >
                        {isSubmitting ? "Signing In..." : "Sign In"}
                    </button>
                    </div>
                </form>

                <p className="text-center text-gray-600 text-xs mt-5">
                    Admin access only
                </p>

            </div>
        </div>
    );
}

export default Login;