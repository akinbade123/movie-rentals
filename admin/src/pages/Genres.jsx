import { useEffect, useState } from "react";
import { Edit, Plus, Trash2, Tag } from "lucide-react";

import Topbar from "../components/Topbar";
import GenreForm from "../components/GenreForm";
import DeleteGenreModal from "../components/DeleteGenreModal";
import api from "../services/api";

function Genres({ setIsOpen }) {
    const [genres, setGenres] = useState([]);
    const [loading, setLoading] = useState(true);

    const [showGenreForm, setShowGenreForm] = useState(false);
    const [editingGenre, setEditingGenre] = useState(null);
    const [deletingGenre, setDeletingGenre] = useState(null);

    useEffect(() => {
        const getGenres = async () => {
            try {
                const response = await api.get("/genres");

                setGenres(response.data);
            } catch (error) {
                // Error handling will be added later
            } finally {
                setLoading(false);
            }
        };

        getGenres();
    }, []);

    const handleAddGenre = (newGenre) => {
        setGenres((currentGenres) => [
            ...currentGenres,
            newGenre,
        ]);
    };

    const handleGenreUpdated = (updatedGenre) => {
        setGenres((currentGenres) =>
            currentGenres.map((genre) =>
                genre._id === updatedGenre._id
                    ? updatedGenre
                    : genre
            )
        );
    };

    const handleDeleteGenre = async () => {
        if (!deletingGenre) {
            return;
        }

        try {
            await api.delete(`/genres/${deletingGenre._id}`);

            setGenres((currentGenres) =>
                currentGenres.filter(
                    (genre) => genre._id !== deletingGenre._id
                )
            );

            setDeletingGenre(null);
        } catch (error) {
            // Error handling will be added later
        }
    };

    const handleOpenAddForm = () => {
        setEditingGenre(null);
        setShowGenreForm(true);
    };

    const handleOpenEditForm = (genre) => {
        setEditingGenre(genre);
        setShowGenreForm(true);
    };

    const handleCloseGenreForm = () => {
        setShowGenreForm(false);
        setEditingGenre(null);
    };

    return (
        <main className="min-h-screen p-4 sm:p-6 lg:p-8 text-white">
            <Topbar setIsOpen={setIsOpen} />

            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-6 mb-6 sm:mb-8">
                <div>
                    <h2 className="font-display text-4xl font-extrabold leading-none sm:text-5xl">
                        Genres
                    </h2>

                    <p className="text-gray-400 mt-2 text-sm sm:text-base">
                        Manage movie genres on your platform.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleOpenAddForm}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-crown-coral hover:bg-crown-coral-hi text-crown-ink text-sm font-medium transition"
                >
                    <Plus size={18} />
                    Add Genre
                </button>
            </div>

            {/* Loading */}
            {loading ? (
                <div className="bg-crown-surface border border-crown-line rounded-lg p-8 text-center">
                    <p className="text-gray-400 text-sm">
                        Loading genres...
                    </p>
                </div>
            ) : genres.length === 0 ? (
                /* Empty State */
                <div className="bg-crown-surface border border-crown-line rounded-lg p-8 text-center">
                    <Tag
                        size={32}
                        className="mx-auto text-gray-500"
                    />

                    <p className="text-gray-300 mt-3">
                        No genres found.
                    </p>

                    <p className="text-gray-500 text-sm mt-1">
                        Add your first genre to get started.
                    </p>
                </div>
            ) : (
                <>
                    {/* ============================= */}
                    {/* Desktop / Tablet Table */}
                    {/* ============================= */}
                    <div className="hidden sm:block bg-crown-surface border border-crown-line rounded-lg overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-crown-raised border-b border-crown-line">
                                    <tr className="text-left text-gray-400 text-xs">
                                        <th className="w-[25%] px-5 py-4 font-medium">
                                            Genre
                                        </th>

                                        <th className="w-[55%] px-5 py-4 font-medium">
                                            Description
                                        </th>

                                        <th className="w-[20%] px-5 py-4 font-medium text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {genres.map((genre) => (
                                        <tr
                                            key={genre._id}
                                            className="border-b border-crown-line last:border-b-0 hover:bg-crown-raised/70 transition"
                                        >
                                            {/* Genre */}
                                            <td className="px-5 py-4 align-top">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="flex items-center justify-center w-9 h-9 rounded-md bg-crown-raised shrink-0">
                                                        <Tag
                                                            size={17}
                                                            className="text-crown-coral"
                                                        />
                                                    </div>

                                                    <span
                                                        className="text-white font-medium truncate"
                                                        title={genre.name}
                                                    >
                                                        {genre.name}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Description */}
                                            <td className="px-5 py-4 align-top">
                                                <p
                                                    className="text-gray-400 text-sm max-w-2xl line-clamp-2"
                                                    title={
                                                        genre.description ||
                                                        "No description"
                                                    }
                                                >
                                                    {genre.description ||
                                                        "No description"}
                                                </p>
                                            </td>

                                            {/* Actions */}
                                            <td className="px-5 py-4 align-top">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleOpenEditForm(genre)
                                                        }
                                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-gray-400 hover:text-white hover:bg-crown-raised text-sm transition"
                                                    >
                                                        <Edit size={15} />
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setDeletingGenre(genre)
                                                        }
                                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-red-400 hover:text-white hover:bg-red-500/20 text-sm transition"
                                                    >
                                                        <Trash2 size={15} />
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* ============================= */}
                    {/* Mobile Cards */}
                    {/* ============================= */}
                    <div className="sm:hidden space-y-3">
                        {genres.map((genre) => (
                            <div
                                key={genre._id}
                                className="bg-crown-surface border border-crown-line rounded-lg p-4"
                            >
                                {/* Genre Header */}
                                <div className="flex items-start gap-3">
                                    <div className="flex items-center justify-center w-10 h-10 rounded-md bg-crown-raised shrink-0">
                                        <Tag
                                            size={18}
                                            className="text-crown-coral"
                                        />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs text-gray-500">
                                            Genre
                                        </p>

                                        <h3
                                            className="text-white font-semibold text-base mt-1 break-words"
                                            title={genre.name}
                                        >
                                            {genre.name}
                                        </h3>
                                    </div>
                                </div>

                                {/* Description */}
                                <div className="mt-4">
                                    <p className="text-xs text-gray-500">
                                        Description
                                    </p>

                                    <p className="text-sm text-gray-400 leading-5 mt-1 break-words">
                                        {genre.description ||
                                            "No description available."}
                                    </p>
                                </div>

                                {/* Actions */}
                                <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-crown-line">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleOpenEditForm(genre)
                                        }
                                        className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-crown-raised border border-crown-line text-gray-300 hover:text-white hover:border-crown-line text-sm transition"
                                    >
                                        <Edit size={15} />
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setDeletingGenre(genre)
                                        }
                                        className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 hover:text-red-300 text-sm transition"
                                    >
                                        <Trash2 size={15} />
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {/* Genre Form */}
            {showGenreForm && (
                <GenreForm
                    genre={editingGenre}
                    onCancel={handleCloseGenreForm}
                    onGenreAdded={handleAddGenre}
                    onGenreUpdated={handleGenreUpdated}
                />
            )}

            {/* Delete Modal */}
            <DeleteGenreModal
                genre={deletingGenre}
                onCancel={() => setDeletingGenre(null)}
                onConfirm={handleDeleteGenre}
            />
        </main>
    );
}

export default Genres;