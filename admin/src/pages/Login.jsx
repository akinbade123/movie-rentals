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
        <div className="relative min-h-screen overflow-hidden bg-crown-ink flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">

            <div className="relative w-full max-w-sm sm:max-w-md">

                <div className="mb-6">
                    <h1>
                        <Logo size="lg" />
                    </h1>
                </div>

                <form
                    onSubmit={handleLogin}
                    className="overflow-hidden bg-crown-surface rounded-md"
                >
                    <div className="p-5 sm:p-7 lg:p-8">
                    <div className="mb-6">
                        <h2 className="text-2xl font-bold text-white">
                            Sign in
                        </h2>

                        <p className="text-gray-400 text-xs sm:text-sm mt-2 leading-5">
                            Use your admin account.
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
                                className="w-full h-12 bg-crown-raised border border-crown-line rounded-md py-3 pl-10 pr-4 text-sm sm:text-base text-white placeholder-gray-500 outline-none focus:border-crown-coral transition"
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
                                className="w-full h-12 bg-crown-raised border border-crown-line rounded-md py-3 pl-10 pr-4 text-sm sm:text-base text-white placeholder-gray-500 outline-none focus:border-crown-coral transition"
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
                        className="w-full h-12 bg-crown-coral hover:bg-crown-coral-hi active:bg-crown-coral-lo disabled:opacity-60 disabled:cursor-not-allowed text-crown-ink text-sm sm:text-base font-bold rounded-md transition"
                    >
                        {isSubmitting ? "Signing in..." : "Sign in"}
                    </button>
                    </div>
                </form>

            </div>
        </div>
    );
}

export default Login;