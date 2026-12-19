
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import Logo from "../components/brand/Logo";
import {
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    UserRound,
} from "lucide-react";

import { API_BASE_URL } from "../config";

function AuthPage() {
    const navigate = useNavigate();
    const location = useLocation();

    const mode =
        location.pathname === "/signin" ? "signin" : "signup";

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        setError("");
        setMessage("");
        setShowPassword(false);
        setShowConfirmPassword(false);
    }, [location.pathname]);

    const switchMode = (newMode) => {
        setError("");
        setMessage("");
        setShowPassword(false);
        setShowConfirmPassword(false);

        setFormData((previous) => ({
            ...previous,
            password: "",
            confirmPassword: "",
        }));

        const path =
            newMode === "signin" ? "/signin" : "/join";

        navigate(path, {
            state: location.state,
        });
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
        setMessage("");
    };

    const readResponse = async (response) => {
        const contentType =
            response.headers.get("content-type") || "";

        if (contentType.includes("application/json")) {
            return response.json();
        }

        return response.text();
    };

    const getErrorMessage = (result, fallback) => {
        if (typeof result === "string" && result.trim()) {
            return result;
        }

        if (Array.isArray(result) && result[0]?.message) {
            return result[0].message;
        }

        return result?.message || result?.error || fallback;
    };

    const getRedirectPath = () => {
        const destination = location.state?.from;

        if (typeof destination === "string") {
            return destination.startsWith("/") &&
                !destination.startsWith("//")
                ? destination
                : "/";
        }

        if (destination && typeof destination === "object") {
            const pathname = destination.pathname || "/";

            if (!pathname.startsWith("/") || pathname.startsWith("//")) {
                return "/";
            }

            return (
                pathname +
                (destination.search || "") +
                (destination.hash || "")
            );
        }

        return "/";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (isSubmitting) return;

        setError("");
        setMessage("");

        const email = formData.email.trim().toLowerCase();
        const password = formData.password;

        if (!email) {
            setError("Please enter your email address.");
            return;
        }

        if (!password) {
            setError("Please enter your password.");
            return;
        }

        if (mode === "signup" && password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (mode === "signup") {
            const name = formData.name.trim();

            if (name.length < 3) {
                setError(
                    "Please enter your full name (at least 3 characters)."
                );
                return;
            }

            if (password !== formData.confirmPassword) {
                setError("Your passwords do not match.");
                return;
            }
        }

        setIsSubmitting(true);

        try {
            if (mode === "signup") {
                // REGISTER USER
                const response = await fetch(
                    `${API_BASE_URL}/users`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            name: formData.name.trim(),
                            email,
                            password,
                        }),
                    }
                );

                const result = await readResponse(response);

                if (!response.ok) {
                    throw new Error(
                        getErrorMessage(
                            result,
                            "Unable to create your account."
                        )
                    );
                }

                // Registration successful. Open the login form.
                setFormData((previous) => ({
                    ...previous,
                    name: "",
                    email,
                    password: "",
                    confirmPassword: "",
                }));

                setShowPassword(false);
                setShowConfirmPassword(false);

                navigate("/signin", {
                    replace: true,
                    state: location.state,
                });

                setMessage(
                    "Account created successfully! You can now sign in."
                );
            } else {
                // LOGIN USER
                const response = await fetch(
                    `${API_BASE_URL}/auth`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            email,
                            password,
                        }),
                    }
                );

                const result = await readResponse(response);

                if (!response.ok) {
                    throw new Error(
                        getErrorMessage(
                            result,
                            "Invalid email or password."
                        )
                    );
                }

                // Read authentication token.
                const token =
                    typeof result === "string"
                        ? result.trim()
                        : result?.token ||
                        result?.["x-auth-token"];

                if (!token) {
                    throw new Error(
                        "The server did not return an authentication token."
                    );
                }

                // Save token for authenticated API requests.
                localStorage.setItem("token", token);

                // Notify Navbar and other authentication listeners.
                window.dispatchEvent(
                    new Event("auth-change")
                );

                window.dispatchEvent(
                    new Event("login-success")
                );

                // Return to the movie the user originally selected.
                const redirectPath = getRedirectPath();

                navigate(redirectPath, {
                    replace: true,
                });
            }
        } catch (err) {
            setError(
                err instanceof TypeError
                    ? "Cannot connect to the backend. Check that your server is running on port 4000."
                    : err.message || "Something went wrong. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const inputClass =
        "h-10 w-full min-w-0 rounded-md border border-[#2a2018] bg-[#151009] pl-10 pr-10 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-[#f5b81c] focus:ring-1 focus:ring-[#f5b81c] md:h-11";

    const labelClass =
        "mb-1 block text-xs font-medium text-gray-300 sm:text-sm";

    return (
        <main className="fixed inset-0 z-[100] h-dvh w-full overflow-hidden bg-[#0d0907] text-white">
            {/* Ambient brand glow */}
            <div className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-crown-gold/15 blur-3xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-48 -right-40 h-[560px] w-[560px] rounded-full bg-crown-clay/15 blur-3xl" aria-hidden="true" />
            <div className="adire-pattern pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />

            <div className="relative flex h-full w-full items-center justify-center overflow-y-auto px-3 py-3 sm:px-6 md:px-8">

                <section className="w-full max-w-[360px] sm:max-w-[390px] md:max-w-[420px] lg:max-w-[430px]">

                    {/* HEADER */}
                    <header className="mb-5 text-center">
                        <Link to="/" aria-label="CrownMovie home" className="mb-5 inline-flex transition hover:opacity-90">
                            <Logo size="lg" />
                        </Link>

                        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                            {mode === "signup"
                                ? "Join CrownMovie"
                                : "Welcome back"}
                        </h1>

                        <p className="mt-1 text-xs leading-5 text-gray-400 sm:text-sm">
                            {mode === "signup"
                                ? "Create your account to get started."
                                : "Sign in to continue watching."}
                        </p>

                    </header>

                    {/* AUTH CARD */}
                    <div className="overflow-hidden rounded-2xl border border-crown-line bg-[#1d160f]/90 shadow-2xl shadow-black/60 backdrop-blur">
                        <div className="kente-stripe h-1 w-full" aria-hidden="true" />
                        <div className="p-4 sm:p-5 md:p-6">

                        {/* TABS */}
                        <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-[#151009] p-1">

                            <button
                                type="button"
                                onClick={() => switchMode("signup")}
                                className={`rounded-md py-2 text-sm font-semibold transition ${mode === "signup"
                                        ? "bg-[#f5b81c] text-crown-ink shadow"
                                        : "text-gray-400 hover:text-white"
                                    }`}
                            >
                                Sign Up
                            </button>

                            <button
                                type="button"
                                onClick={() => switchMode("signin")}
                                className={`rounded-md py-2 text-sm font-semibold transition ${mode === "signin"
                                        ? "bg-[#f5b81c] text-crown-ink shadow"
                                        : "text-gray-400 hover:text-white"
                                    }`}
                            >
                                Sign In
                            </button>

                        </div>

                        {/* ERROR */}
                        {error && (
                            <p
                                role="alert"
                                className="mb-3 break-words rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs leading-5 text-red-300 sm:text-sm"
                            >
                                {error}
                            </p>
                        )}

                        {/* SUCCESS MESSAGE */}
                        {message && (
                            <p
                                role="status"
                                className="mb-3 break-words rounded-md border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs leading-5 text-sky-200 sm:text-sm"
                            >
                                {message}
                            </p>
                        )}

                        {/* FORM */}
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-3 [@media(max-height:650px)]:space-y-2"
                        >

                            {/* FULL NAME */}
                            {mode === "signup" && (
                                <div>

                                    <label
                                        htmlFor="name"
                                        className={labelClass}
                                    >
                                        Full name
                                    </label>

                                    <div className="relative">

                                        <UserRound
                                            size={17}
                                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                                        />

                                        <input
                                            id="name"
                                            name="name"
                                            type="text"
                                            autoComplete="name"
                                            placeholder="Enter your full name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            required
                                            minLength={3}
                                            className={inputClass}
                                        />

                                    </div>
                                </div>
                            )}

                            {/* EMAIL */}
                            <div>

                                <label
                                    htmlFor="email"
                                    className={labelClass}
                                >
                                    Email address
                                </label>

                                <div className="relative">

                                    <Mail
                                        size={17}
                                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                                    />

                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="you@example.com"
                                        value={formData.email}
                                        onChange={handleChange}
                                        required
                                        className={inputClass}
                                    />

                                </div>
                            </div>

                            {/* PASSWORD */}
                            <div>

                                <label
                                    htmlFor="password"
                                    className={labelClass}
                                >
                                    Password
                                </label>

                                <div className="relative">

                                    <LockKeyhole
                                        size={17}
                                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                                    />

                                    <input
                                        id="password"
                                        name="password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        autoComplete={
                                            mode === "signup"
                                                ? "new-password"
                                                : "current-password"
                                        }
                                        placeholder={
                                            mode === "signup"
                                                ? "At least 8 characters"
                                                : "Enter your password"
                                        }
                                        value={formData.password}
                                        onChange={handleChange}
                                        required
                                        minLength={mode === "signup" ? 8 : undefined}
                                        className={inputClass}
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword(
                                                (previous) => !previous
                                            )
                                        }
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                    >
                                        {showPassword ? (
                                            <EyeOff size={17} />
                                        ) : (
                                            <Eye size={17} />
                                        )}
                                    </button>

                                </div>
                            </div>

                            {/* CONFIRM PASSWORD */}
                            {mode === "signup" && (
                                <div>

                                    <label
                                        htmlFor="confirmPassword"
                                        className={labelClass}
                                    >
                                        Confirm password
                                    </label>

                                    <div className="relative">

                                        <LockKeyhole
                                            size={17}
                                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                                        />

                                        <input
                                            id="confirmPassword"
                                            name="confirmPassword"
                                            type={
                                                showConfirmPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            autoComplete="new-password"
                                            placeholder="Enter password again"
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                            required
                                            className={inputClass}
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowConfirmPassword(
                                                    (previous) => !previous
                                                )
                                            }
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                                            aria-label={
                                                showConfirmPassword
                                                    ? "Hide confirm password"
                                                    : "Show confirm password"
                                            }
                                        >
                                            {showConfirmPassword ? (
                                                <EyeOff size={17} />
                                            ) : (
                                                <Eye size={17} />
                                            )}
                                        </button>

                                    </div>
                                </div>
                            )}

                            {/* FORGOT PASSWORD */}
                            {mode === "signin" && (
                                <div className="flex justify-end">

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setMessage(
                                                "Password recovery will be added later."
                                            )
                                        }
                                        className="text-xs text-sky-400 hover:text-white hover:underline"
                                    >
                                        Forgot password?
                                    </button>

                                </div>
                            )}

                            {/* SUBMIT */}
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="min-h-10 w-full rounded-full bg-[#f5b81c] px-4 py-2.5 text-sm font-bold text-crown-ink transition hover:bg-[#d99a0b] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 md:min-h-11"
                            >
                                {isSubmitting
                                    ? mode === "signup"
                                        ? "Creating account..."
                                        : "Signing in..."
                                    : mode === "signup"
                                        ? "Create Account"
                                        : "Sign In"}
                            </button>

                        </form>

                        {/* SWITCH MODE */}
                        <p className="mt-4 text-center text-xs leading-5 text-gray-400 sm:text-sm">

                            {mode === "signup"
                                ? "Already have an account?"
                                : "New to CrownMovie?"}{" "}

                            <button
                                type="button"
                                onClick={() =>
                                    switchMode(
                                        mode === "signup"
                                            ? "signin"
                                            : "signup"
                                    )
                                }
                                className="font-semibold text-sky-400 hover:text-white hover:underline"
                            >
                                {mode === "signup"
                                    ? "Sign In"
                                    : "Create an account"}
                            </button>

                        </p>

                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}

export default AuthPage;
