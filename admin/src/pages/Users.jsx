import { useEffect, useState } from "react";
import {
  Shield,
  User,
  Users as UsersIcon,
  ArrowUp,
  ArrowDown,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  UserSearch,
  Copy,
  Check,
} from "lucide-react";

import Topbar from "../components/Topbar";
import DeleteUserModal from "../components/DeleteUserModal";
import api from "../services/api";

function Users({ setIsOpen }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState("");

  const [searchError, setSearchError] = useState("");
  const [userIdError, setUserIdError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: 20,
    totalUsers: 0,
    totalPages: 0,
  });

  const [deletingUser, setDeletingUser] = useState(null);

  const [copiedUserId, setCopiedUserId] = useState("");

  const getUsers = async (page = 1, searchValue = "") => {
    try {
      setLoading(true);
      setSearchError("");

      const response = await api.get("/users", {
        params: {
          page,
          limit: 20,
          search: searchValue.trim(),
        },
      });

      setUsers(response.data.users || []);

      setPagination(
        response.data.pagination || {
          currentPage: page,
          limit: 20,
          totalUsers: 0,
          totalPages: 0,
        }
      );

      setCurrentPage(page);
    } catch (error) {
      setUsers([]);

      setSearchError(
        error.response?.data || "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getUsers(1, "");
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();

    setUserIdError("");
    setCurrentPage(1);

    getUsers(1, search);
  };

  const handleClearSearch = () => {
    setSearch("");
    setSearchError("");
    setCurrentPage(1);

    getUsers(1, "");
  };

  const handleFindUserById = async (e) => {
    e.preventDefault();

    setUserIdError("");

    const trimmedUserId = userId.trim();

    if (!trimmedUserId) {
      setUserIdError("Please enter a user ID.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.get(
        `/ users / ${ trimmedUserId } `
      );

      setUsers([response.data]);

      setPagination({
        currentPage: 1,
        limit: 1,
        totalUsers: 1,
        totalPages: 1,
      });

      setCurrentPage(1);
    } catch (error) {
      setUsers([]);

      setPagination({
        currentPage: 1,
        limit: 1,
        totalUsers: 0,
        totalPages: 0,
      });

      setUserIdError(
        error.response?.data || "User not found."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClearUserId = () => {
    setUserId("");
    setUserIdError("");

    getUsers(1, search);
  };

  const handlePreviousPage = () => {
    if (currentPage <= 1) {
      return;
    }

    const previousPage = currentPage - 1;

    getUsers(previousPage, search);
  };

  const handleNextPage = () => {
    if (currentPage >= pagination.totalPages) {
      return;
    }

    const nextPage = currentPage + 1;

    getUsers(nextPage, search);
  };

  const handlePromote = async (userId) => {
    try {
      const response = await api.put(
        `/ users / ${ userId }/promote`
      );

setUsers((currentUsers) =>
    currentUsers.map((user) =>
        user._id === response.data._id
            ? response.data
            : user
    )
);
    } catch (error) {
    // Error handling will be added later
}
  };

const handleDemote = async (userId) => {
    try {
        const response = await api.put(
            `/users/${userId}/demote`
        );

        setUsers((currentUsers) =>
            currentUsers.map((user) =>
                user._id === response.data._id
                    ? response.data
                    : user
            )
        );
    } catch (error) {
        // Error handling will be added later
    }
};

const handleDelete = async () => {
    if (!deletingUser) {
        return;
    }

    try {
        await api.delete(`/users/${deletingUser._id}`);

        setUsers((currentUsers) =>
            currentUsers.filter(
                (user) => user._id !== deletingUser._id
            )
        );

        setPagination((currentPagination) => ({
            ...currentPagination,
            totalUsers: Math.max(
                currentPagination.totalUsers - 1,
                0
            ),
        }));

        setDeletingUser(null);
    } catch (error) {
        // Error handling will be added later
    }
};

const handleCopyUserId = async (id) => {
    try {
        await navigator.clipboard.writeText(id);

        setCopiedUserId(id);

        setTimeout(() => {
            setCopiedUserId("");
        }, 1500);
    } catch (error) {
        // Copy error handling will be added later
    }
};

return (
    <main className="min-h-screen p-4 sm:p-6 lg:p-8 text-white">
        <Topbar setIsOpen={setIsOpen} />

        {/* Page Header */}
        <div className="mt-6 mb-6">
            <h2 className="font-display text-4xl font-extrabold leading-none sm:text-5xl">
                Users
            </h2>

            <p className="text-gray-400 mt-2 text-sm sm:text-base">
                Manage users and administrator access.
            </p>
        </div>

        {/* Search Users */}
        <form
            onSubmit={handleSearch}
            className="bg-crown-surface border border-crown-line rounded-lg p-4 sm:p-5 mb-4"
        >
            <div className="mb-3">
                <h3 className="text-sm font-medium text-white">
                    Search Users
                </h3>

                <p className="text-xs text-gray-500 mt-1">
                    Search by name or email address.
                </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                    />

                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by name or email..."
                        className="w-full h-11 bg-crown-raised border border-crown-line rounded-md pl-10 pr-4 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral transition"
                    />
                </div>

                <button
                    type="submit"
                    className="w-full sm:w-auto h-11 px-5 rounded-md bg-crown-coral hover:bg-crown-coral-hi text-crown-ink text-sm font-medium transition"
                >
                    Search
                </button>

                {search && (
                    <button
                        type="button"
                        onClick={handleClearSearch}
                        className="w-full sm:w-auto h-11 px-5 rounded-md border border-crown-line text-gray-300 hover:bg-crown-raised hover:text-white text-sm font-medium transition"
                    >
                        Clear
                    </button>
                )}
            </div>

            {searchError && (
                <p className="text-red-400 text-sm mt-3">
                    {searchError}
                </p>
            )}
        </form>

        {/* Find User By ID */}
        <form
            onSubmit={handleFindUserById}
            className="bg-crown-surface border border-crown-line rounded-lg p-4 sm:p-5 mb-6"
        >
            <div className="mb-3">
                <h3 className="text-sm font-medium text-white">
                    Find User by ID
                </h3>

                <p className="text-xs text-gray-500 mt-1">
                    Enter a user's ID to find one particular user.
                </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <UserSearch
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                    />

                    <input
                        type="text"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        placeholder="Enter user ID..."
                        className="w-full h-11 bg-crown-raised border border-crown-line rounded-md pl-10 pr-4 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral transition"
                    />
                </div>

                <button
                    type="submit"
                    className="w-full sm:w-auto h-11 px-5 rounded-md bg-crown-coral hover:bg-crown-coral-hi text-crown-ink text-sm font-medium transition"
                >
                    Find User
                </button>

                {userId && (
                    <button
                        type="button"
                        onClick={handleClearUserId}
                        className="w-full sm:w-auto h-11 px-5 rounded-md border border-crown-line text-gray-300 hover:bg-crown-raised hover:text-white text-sm font-medium transition"
                    >
                        Clear
                    </button>
                )}
            </div>

            {userIdError && (
                <p className="text-red-400 text-sm mt-3">
                    {userIdError}
                </p>
            )}
        </form>

        {/* Users Table */}
        {loading ? (
            <div className="bg-crown-surface border border-crown-line rounded-lg p-8 text-center">
                <p className="text-gray-400 text-sm">
                    Loading users...
                </p>
            </div>
        ) : users.length === 0 ? (
            <div className="bg-crown-surface border border-crown-line rounded-lg p-8 text-center">
                <UsersIcon
                    size={32}
                    className="mx-auto text-gray-500"
                />

                <p className="text-gray-300 mt-3">
                    No users found.
                </p>

                <p className="text-gray-500 text-sm mt-1">
                    Try another search or user ID.
                </p>
            </div>
        ) : (
            <>
                <div className="bg-crown-surface border border-crown-line rounded-lg overflow-hidden">
                    {/* Desktop / Tablet */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full min-w-[850px]">
                            <thead className="bg-crown-raised border-b border-crown-line">
                                <tr className="text-left text-gray-400 text-xs">
                                    <th className="px-4 lg:px-5 py-4 font-medium">
                                        User
                                    </th>

                                    <th className="px-4 lg:px-5 py-4 font-medium">
                                        Email
                                    </th>

                                    <th className="px-4 lg:px-5 py-4 font-medium">
                                        User ID
                                    </th>

                                    <th className="px-4 lg:px-5 py-4 font-medium">
                                        Role
                                    </th>

                                    <th className="px-4 lg:px-5 py-4 font-medium text-right">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {users.map((user) => (
                                    <tr
                                        key={user._id}
                                        className="border-b border-crown-line last:border-b-0 hover:bg-crown-raised/70 transition"
                                    >
                                        {/* User */}
                                        <td className="px-4 lg:px-5 py-4">
                                            <div className="flex items-center gap-3 min-w-[160px]">
                                                <div className="flex items-center justify-center w-9 h-9 rounded-md bg-crown-raised shrink-0">
                                                    <User
                                                        size={17}
                                                        className="text-crown-coral"
                                                    />
                                                </div>

                                                <span
                                                    className="text-white font-medium truncate"
                                                    title={user.name}
                                                >
                                                    {user.name}
                                                </span>
                                            </div>
                                        </td>

                                        {/* Email */}
                                        <td className="px-4 lg:px-5 py-4">
                                            <span
                                                className="block text-gray-400 text-sm truncate max-w-[220px]"
                                                title={user.email}
                                            >
                                                {user.email}
                                            </span>
                                        </td>

                                        {/* User ID */}
                                        <td className="px-4 lg:px-5 py-4">
                                            <div className="flex items-center gap-2 min-w-[180px]">
                                                <span
                                                    className="font-mono text-xs text-gray-500 truncate max-w-[150px]"
                                                    title={user._id}
                                                >
                                                    {user._id}
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleCopyUserId(user._id)
                                                    }
                                                    className="flex items-center justify-center w-7 h-7 rounded-md text-gray-500 hover:text-crown-coral hover:bg-crown-raised transition shrink-0"
                                                    title="Copy user ID"
                                                >
                                                    {copiedUserId === user._id ? (
                                                        <Check size={14} />
                                                    ) : (
                                                        <Copy size={14} />
                                                    )}
                                                </button>
                                            </div>
                                        </td>

                                        {/* Role */}
                                        <td className="px-4 lg:px-5 py-4">
                                            {user.isAdmin ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-crown-raised border border-crown-coral/30 text-crown-coral-hi text-xs whitespace-nowrap">
                                                    <Shield size={13} />
                                                    Admin
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-crown-raised text-gray-400 text-xs whitespace-nowrap">
                                                    <User size={13} />
                                                    User
                                                </span>
                                            )}
                                        </td>

                                        {/* Actions */}
                                        <td className="px-4 lg:px-5 py-4">
                                            <div className="flex items-center justify-end gap-1">
                                                {!user.isAdmin && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handlePromote(user._id)
                                                        }
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md text-crown-coral-hi hover:text-white hover:bg-crown-raised text-sm transition whitespace-nowrap"
                                                    >
                                                        <ArrowUp size={15} />
                                                        Promote
                                                    </button>
                                                )}

                                                {user.isAdmin && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDemote(user._id)
                                                        }
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md text-crown-ice hover:text-white hover:bg-crown-ice/10 text-sm transition whitespace-nowrap"
                                                    >
                                                        <ArrowDown size={15} />
                                                        Demote
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeletingUser(user)
                                                    }
                                                    className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md text-red-400 hover:text-white hover:bg-red-500/20 text-sm transition whitespace-nowrap"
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

                    {/* Mobile */}
                    <div className="md:hidden divide-y divide-crown-line">
                        {users.map((user) => (
                            <div
                                key={user._id}
                                className="p-4 sm:p-5 hover:bg-crown-raised/60 transition"
                            >
                                {/* User */}
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="flex items-center justify-center w-10 h-10 rounded-md bg-crown-raised shrink-0">
                                            <User
                                                size={18}
                                                className="text-crown-coral"
                                            />
                                        </div>

                                        <div className="min-w-0">
                                            <h3
                                                className="text-white font-semibold text-sm sm:text-base truncate"
                                                title={user.name}
                                            >
                                                {user.name}
                                            </h3>

                                            <p
                                                className="text-gray-500 text-xs mt-1 truncate"
                                                title={user.email}
                                            >
                                                {user.email}
                                            </p>
                                        </div>
                                    </div>

                                    {user.isAdmin ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-crown-raised border border-crown-coral/30 text-crown-coral-hi text-xs shrink-0">
                                            <Shield size={12} />
                                            Admin
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-crown-raised text-gray-400 text-xs shrink-0">
                                            <User size={12} />
                                            User
                                        </span>
                                    )}
                                </div>

                                {/* User ID */}
                                <div className="mt-4 p-3 bg-crown-ink border border-crown-line rounded-md">
                                    <p className="text-xs text-gray-500 mb-1">
                                        User ID
                                    </p>

                                    <div className="flex items-center justify-between gap-2">
                                        <span
                                            className="font-mono text-xs text-gray-400 truncate"
                                            title={user._id}
                                        >
                                            {user._id}
                                        </span>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleCopyUserId(user._id)
                                            }
                                            className="flex items-center justify-center w-8 h-8 rounded-md text-gray-500 hover:text-crown-coral hover:bg-crown-raised transition shrink-0"
                                            title="Copy user ID"
                                        >
                                            {copiedUserId === user._id ? (
                                                <Check size={15} />
                                            ) : (
                                                <Copy size={15} />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex flex-wrap gap-2 mt-4">
                                    {!user.isAdmin && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handlePromote(user._id)
                                            }
                                            className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-crown-raised border border-crown-line text-crown-coral-hi hover:text-white hover:border-crown-coral text-xs sm:text-sm transition"
                                        >
                                            <ArrowUp size={15} />
                                            Promote
                                        </button>
                                    )}

                                    {user.isAdmin && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDemote(user._id)
                                            }
                                            className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-crown-raised border border-crown-line text-crown-ice hover:text-white hover:border-crown-ice text-xs sm:text-sm transition"
                                        >
                                            <ArrowDown size={15} />
                                            Demote
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setDeletingUser(user)}
                                        className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-crown-raised border border-red-500/20 text-red-400 hover:text-white hover:border-red-500 hover:bg-red-500/10 text-xs sm:text-sm transition"
                                    >
                                        <Trash2 size={15} />
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-5">
                        <p className="text-sm text-gray-500">
                            Showing{" "}
                            <span className="text-gray-300">
                                {(currentPage - 1) * pagination.limit + 1}
                            </span>{" "}
                            -{" "}
                            <span className="text-gray-300">
                                {Math.min(
                                    currentPage * pagination.limit,
                                    pagination.totalUsers
                                )}
                            </span>{" "}
                            of{" "}
                            <span className="text-gray-300">
                                {pagination.totalUsers}
                            </span>{" "}
                            users
                        </p>

                        <div className="flex items-center justify-between sm:justify-end gap-2">
                            <button
                                type="button"
                                onClick={handlePreviousPage}
                                disabled={currentPage === 1}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-crown-line text-gray-300 hover:bg-crown-raised hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition"
                            >
                                <ChevronLeft size={16} />

                                <span className="hidden sm:inline">
                                    Previous
                                </span>
                            </button>

                            <span className="px-2 sm:px-3 py-2 text-sm text-gray-400">
                                Page{" "}
                                <span className="text-white font-medium">
                                    {currentPage}
                                </span>{" "}
                                of{" "}
                                <span className="text-white font-medium">
                                    {pagination.totalPages}
                                </span>
                            </span>

                            <button
                                type="button"
                                onClick={handleNextPage}
                                disabled={
                                    currentPage >= pagination.totalPages
                                }
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-crown-line text-gray-300 hover:bg-crown-raised hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition"
                            >
                                <span className="hidden sm:inline">
                                    Next
                                </span>

                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </>
        )}

        <DeleteUserModal
            user={deletingUser}
            onCancel={() => setDeletingUser(null)}
            onConfirm={handleDelete}
        />
    </main>
);
}

export default Users;