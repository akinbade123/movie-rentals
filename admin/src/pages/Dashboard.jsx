
import { useEffect, useState } from "react";

import {
    Film,
    Tags,
    Users,
    Bookmark,
} from "lucide-react";

import Topbar from "../components/Topbar";
import api from "../services/api";

function Dashboard({ setIsOpen }) {
    const [stats, setStats] = useState({
        movies: 0,
        genres: 0,
        users: 0,
        watchlists: 0,
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const getStats = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get("/dashboard");

                if (cancelled) return;

                setStats({
                    movies: response.data.movies ?? 0,
                    genres: response.data.genres ?? 0,
                    users: response.data.users ?? 0,
                    watchlists: response.data.watchlists ?? 0,
                });
            } catch (error) {
                if (cancelled) return;

                const status = error.response?.status;

                if (status === 401) {
                    setError(
                        "Authentication failed. Please sign in again. Your admin request needs a valid authentication token."
                    );
                } else if (status === 403) {
                    setError(
                        "Access denied. Your account must have administrator permissions."
                    );
                } else {
                    setError(
                        error.response?.data ||
                        "Unable to load dashboard statistics. Check that your backend is running."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        getStats();

        return () => {
            cancelled = true;
        };
    }, [retryCount]);

    const cards = [
        {
            title: "Movies",
            value: stats.movies,
            icon: Film,
        },
        {
            title: "Genres",
            value: stats.genres,
            icon: Tags,
        },
        {
            title: "Users",
            value: stats.users,
            icon: Users,
        },
        {
            title: "Watchlists",
            value: stats.watchlists,
            icon: Bookmark,
        },
    ];

    return (
        <main className="min-h-screen p-4 text-white sm:p-6 lg:p-8">
            <Topbar setIsOpen={setIsOpen} />

            <div className="mb-8 mt-6">
                <h2 className="text-2xl font-bold sm:text-3xl">
                    Dashboard
                </h2>

                <p className="mt-2 text-sm text-gray-400 sm:text-base">
                    Manage your movie platform from here.
                </p>
            </div>

            {error && (
                <div
                    role="alert"
                    className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4"
                >
                    <p className="text-sm leading-6 text-red-300">
                        {typeof error === "string"
                            ? error
                            : "An unexpected error occurred while loading dashboard statistics."}
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            setRetryCount((previous) => previous + 1)
                        }
                        className="mt-3 rounded-md bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-600"
                    >
                        Try again
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
                {cards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div
                            key={card.title}
                            className="rounded-lg border border-[#3d2f24] bg-[#2a2018] p-5"
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-400">
                                        {card.title}
                                    </p>

                                    <h3 className="mt-2 text-2xl font-bold sm:text-3xl">
                                        {loading ? "..." : card.value}
                                    </h3>
                                </div>

                                <div className="rounded-lg bg-[#0d0907] p-3">
                                    <Icon
                                        size={22}
                                        className="text-[#f5b81c]"
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </main>
    );
}

export default Dashboard;
