import { useEffect, useState } from "react";
import {
    Bookmark,
    Film,
    User,
    Trash2,
} from "lucide-react";

import Topbar from "../components/Topbar";
import api from "../services/api";

function Watchlists({ setIsOpen }) {
    const [watchlists, setWatchlists] = useState([]);
    const [loading, setLoading] = useState(true);

    const getWatchlists = async () => {
        try {
            const response = await api.get("/watchlists/admin");

            setWatchlists(response.data);
        } catch (error) {
            setWatchlists([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        getWatchlists();
    }, []);

    const handleDelete = async (watchlistId) => {
        try {
            await api.delete(
                `/watchlists/admin/${watchlistId}`
            );

            setWatchlists((currentWatchlists) =>
                currentWatchlists.filter(
                    (watchlist) =>
                        watchlist._id !== watchlistId
                )
            );
        } catch (error) {
            // Error handling will be added later
        }
    };

    const formatDate = (date) => {
        if (!date) {
            return "—";
        }

        return new Date(date).toLocaleDateString(
            "en-US",
            {
                year: "numeric",
                month: "short",
                day: "numeric",
            }
        );
    };

    return (
        <main className="min-h-screen p-4 sm:p-6 lg:p-8 text-white">
            <Topbar setIsOpen={setIsOpen} />

            {/* Page Header */}
            <div className="mt-6 mb-6">
                <h2 className="font-display text-4xl font-extrabold leading-none sm:text-5xl">
                    Watchlists
                </h2>

                <p className="text-gray-400 mt-2 text-sm sm:text-base">
                    View movies saved by users.
                </p>
            </div>

            {/* Content */}
            {loading ? (
                <div className="bg-crown-surface border border-crown-line rounded-lg p-8 text-center">
                    <p className="text-gray-400 text-sm">
                        Loading watchlists...
                    </p>
                </div>
            ) : watchlists.length === 0 ? (
                <div className="bg-crown-surface border border-crown-line rounded-lg p-8 text-center">
                    <Bookmark
                        size={32}
                        className="mx-auto text-gray-500"
                    />

                    <p className="text-gray-300 mt-3">
                        No watchlist entries found.
                    </p>

                    <p className="text-gray-500 text-sm mt-1">
                        Users have not added any movies to their
                        watchlists yet.
                    </p>
                </div>
            ) : (
                <div className="bg-crown-surface border border-crown-line rounded-lg overflow-hidden">
                    {/* Desktop / Tablet */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full min-w-[750px]">
                            <thead className="bg-crown-raised border-b border-crown-line">
                                <tr className="text-left text-gray-400 text-xs">
                                    <th className="px-4 lg:px-5 py-4 font-medium">
                                        User
                                    </th>

                                    <th className="px-4 lg:px-5 py-4 font-medium">
                                        Movie
                                    </th>

                                    <th className="px-4 lg:px-5 py-4 font-medium">
                                        Added
                                    </th>

                                    <th className="px-4 lg:px-5 py-4 font-medium text-right">
                                        Action
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {watchlists.map((watchlist) => (
                                    <tr
                                        key={watchlist._id}
                                        className="border-b border-crown-line last:border-b-0 hover:bg-crown-raised/70 transition"
                                    >
                                        {/* User */}
                                        <td className="px-4 lg:px-5 py-4">
                                            <div className="flex items-center gap-3 min-w-[180px]">
                                                <div className="flex items-center justify-center w-9 h-9 rounded-md bg-crown-raised shrink-0">
                                                    <User
                                                        size={17}
                                                        className="text-crown-coral"
                                                    />
                                                </div>

                                                <div className="min-w-0">
                                                    <p
                                                        className="text-white font-medium truncate"
                                                        title={
                                                            watchlist.user?.name
                                                        }
                                                    >
                                                        {watchlist.user?.name ||
                                                            "Unknown user"}
                                                    </p>

                                                    <p
                                                        className="text-gray-500 text-xs mt-1 truncate"
                                                        title={
                                                            watchlist.user?.email
                                                        }
                                                    >
                                                        {watchlist.user?.email ||
                                                            "No email"}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Movie */}
                                        <td className="px-4 lg:px-5 py-4">
                                            <div className="flex items-center gap-3 min-w-[200px]">
                                                <div className="flex items-center justify-center w-9 h-9 rounded-md bg-crown-raised shrink-0">
                                                    <Film
                                                        size={17}
                                                        className="text-crown-coral-hi"
                                                    />
                                                </div>

                                                <p
                                                    className="text-gray-200 text-sm font-medium truncate"
                                                    title={
                                                        watchlist.movie?.title
                                                    }
                                                >
                                                    {watchlist.movie?.title ||
                                                        "Movie not found"}
                                                </p>
                                            </div>
                                        </td>

                                        {/* Date */}
                                        <td className="px-4 lg:px-5 py-4">
                                            <span className="text-gray-400 text-sm whitespace-nowrap">
                                                {formatDate(
                                                    watchlist.createdAt
                                                )}
                                            </span>
                                        </td>

                                        {/* Action */}
                                        <td className="px-4 lg:px-5 py-4">
                                            <div className="flex justify-end">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(
                                                            watchlist._id
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-red-400 hover:text-white hover:bg-red-500/20 text-sm transition"
                                                >
                                                    <Trash2 size={15} />
                                                    Remove
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile */}
                    <div className="md:hidden divide-y divide-crown-line">
                        {watchlists.map((watchlist) => (
                            <div
                                key={watchlist._id}
                                className="p-4 sm:p-5 hover:bg-crown-raised/60 transition"
                            >
                                {/* User */}
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center justify-center w-10 h-10 rounded-md bg-crown-raised shrink-0">
                                        <User
                                            size={18}
                                            className="text-crown-coral"
                                        />
                                    </div>

                                    <div className="min-w-0">
                                        <p
                                            className="text-white font-semibold text-sm sm:text-base truncate"
                                            title={
                                                watchlist.user?.name
                                            }
                                        >
                                            {watchlist.user?.name ||
                                                "Unknown user"}
                                        </p>

                                        <p
                                            className="text-gray-500 text-xs mt-1 truncate"
                                            title={
                                                watchlist.user?.email
                                            }
                                        >
                                            {watchlist.user?.email ||
                                                "No email"}
                                        </p>
                                    </div>
                                </div>

                                {/* Movie */}
                                <div className="mt-4 p-3 bg-crown-ink border border-crown-line rounded-md">
                                    <div className="flex items-center gap-3">
                                        <Film
                                            size={17}
                                            className="text-crown-coral-hi shrink-0"
                                        />

                                        <div className="min-w-0">
                                            <p className="text-xs text-gray-500">
                                                Movie
                                            </p>

                                            <p
                                                className="text-sm text-gray-200 font-medium mt-1 truncate"
                                                title={
                                                    watchlist.movie?.title
                                                }
                                            >
                                                {watchlist.movie?.title ||
                                                    "Movie not found"}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Date + Action */}
                                <div className="flex items-center justify-between gap-3 mt-4">
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Added
                                        </p>

                                        <p className="text-sm text-gray-400 mt-1">
                                            {formatDate(
                                                watchlist.createdAt
                                            )}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDelete(
                                                watchlist._id
                                            )
                                        }
                                        className="inline-flex items-center gap-2 px-3 py-2.5 rounded-md bg-crown-raised border border-red-500/20 text-red-400 hover:text-white hover:border-red-500 hover:bg-red-500/10 text-xs sm:text-sm transition"
                                    >
                                        <Trash2 size={15} />
                                        Remove
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </main>
    );
}

export default Watchlists;