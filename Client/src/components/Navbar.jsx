import { useEffect, useRef, useState } from "react";
import { Bookmark, LogIn, LogOut, Menu, Search, UserRound, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import Logo from "./brand/Logo";
import { BRAND } from "../brand";

const hasToken = () => {
    try {
        return Boolean(localStorage.getItem("token"));
    } catch {
        return false;
    }
};

const NAV_LINKS = [
    { to: "/", label: "Home", end: true },
    { to: "/genres", label: "Browse" },
    { to: "/my-list", label: "My List" },
];

const linkClass = ({ isActive }) =>
    `flex h-full items-center border-b-2 text-base font-medium ${isActive
        ? "border-crown-coral text-white"
        : "border-transparent text-gray-300 hover:text-white"
    }`;

const Navbar = () => {
    const navigate = useNavigate();

    const [isAuthenticated, setIsAuthenticated] = useState(hasToken);
    const [accountOpen, setAccountOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const accountRef = useRef(null);
    const searchRef = useRef(null);

    // Keep the signed-in state in sync with login/logout elsewhere.
    useEffect(() => {
        const sync = () => setIsAuthenticated(hasToken());

        window.addEventListener("storage", sync);
        window.addEventListener("auth-change", sync);
        window.addEventListener("login-success", sync);

        return () => {
            window.removeEventListener("storage", sync);
            window.removeEventListener("auth-change", sync);
            window.removeEventListener("login-success", sync);
        };
    }, []);

    // Close menus on outside click or Escape.
    useEffect(() => {
        const handlePointer = (event) => {
            if (accountRef.current && !accountRef.current.contains(event.target)) {
                setAccountOpen(false);
            }
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setSearchOpen(false);
            }
        };

        const handleKey = (event) => {
            if (event.key === "Escape") {
                setAccountOpen(false);
                setSearchOpen(false);
                setMobileOpen(false);
            }
        };

        document.addEventListener("pointerdown", handlePointer);
        document.addEventListener("keydown", handleKey);

        return () => {
            document.removeEventListener("pointerdown", handlePointer);
            document.removeEventListener("keydown", handleKey);
        };
    }, []);

    const handleSearch = (event) => {
        event.preventDefault();
        const query = searchQuery.trim();
        if (!query) return;

        setSearchOpen(false);
        setMobileOpen(false);
        navigate(`/search?q=${encodeURIComponent(query)}`);
    };

    const handleSignOut = () => {
        localStorage.removeItem("token");
        setIsAuthenticated(false);
        setAccountOpen(false);
        setMobileOpen(false);
        window.dispatchEvent(new Event("auth-change"));
        navigate("/signin");
    };

    const closeMobile = () => setMobileOpen(false);

    return (
        <nav className="fixed left-0 top-0 z-[100] w-full bg-crown-ink text-white">
            <div className="mx-auto flex h-12 w-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:h-14 sm:px-5 lg:h-16 lg:px-12">
                {/* LEFT */}
                <div className="flex h-full min-w-0 items-center gap-2 lg:gap-10">
                    <button
                        type="button"
                        onClick={() => setMobileOpen((open) => !open)}
                        className="flex h-9 w-9 items-center justify-center rounded-md text-gray-200 transition hover:bg-white/10 lg:hidden"
                        aria-label="Toggle navigation menu"
                        aria-expanded={mobileOpen}
                    >
                        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>

                    <Link to="/" aria-label={`${BRAND.name} home`} className="flex items-center">
                        <Logo />
                    </Link>

                    <div className="hidden h-full items-center gap-7 lg:flex">
                        {NAV_LINKS.map((link) => (
                            <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
                                {link.label}
                            </NavLink>
                        ))}
                    </div>
                </div>

                {/* RIGHT */}
                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                    {/* SEARCH */}
                    <div ref={searchRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setSearchOpen((open) => !open)}
                            className="flex h-9 w-9 items-center justify-center rounded-md text-gray-200 transition hover:bg-white/10 hover:text-white sm:h-10 sm:w-10"
                            aria-label="Search movies"
                            aria-expanded={searchOpen}
                        >
                            <Search size={20} />
                        </button>

                        {searchOpen && (
                            <form
                                onSubmit={handleSearch}
                                className="absolute right-0 top-full z-[130] mt-3 flex w-[min(90vw,340px)] items-center gap-2 rounded-md bg-crown-raised py-2 pl-4 pr-2 shadow-xl shadow-crown-night"
                            >
                                <input
                                    type="search"
                                    placeholder="Search movies…"
                                    value={searchQuery}
                                    onChange={(event) => setSearchQuery(event.target.value)}
                                    autoFocus
                                    className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                                />
                                <button
                                    type="submit"
                                    className="rounded bg-crown-coral px-3 py-2 text-sm font-bold text-crown-ink transition hover:bg-crown-coral-hi"
                                >
                                    Search
                                </button>
                            </form>
                        )}
                    </div>

                    {/* ACCOUNT */}
                    <div ref={accountRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setAccountOpen((open) => !open)}
                            className="flex h-9 w-9 items-center justify-center rounded-md text-gray-200 transition hover:bg-white/10 hover:text-white sm:h-10 sm:w-10"
                            aria-label="Open account menu"
                            aria-expanded={accountOpen}
                        >
                            <UserRound size={20} />
                        </button>

                        {accountOpen && (
                            <div className="absolute right-0 top-full z-[125] mt-3 w-64 overflow-hidden rounded-md bg-crown-raised shadow-xl shadow-crown-night">
                                <div className="p-2">
                                    {isAuthenticated ? (
                                        <>
                                            <Link
                                                to="/my-list"
                                                onClick={() => setAccountOpen(false)}
                                                className="flex items-center gap-3 rounded px-3 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/5 hover:text-white"
                                            >
                                                <Bookmark size={17} className="text-crown-muted" />
                                                My List
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={handleSignOut}
                                                className="flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm font-medium text-gray-200 transition hover:bg-white/5 hover:text-white"
                                            >
                                                <LogOut size={17} className="text-crown-muted" />
                                                Sign out
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <p className="px-3 pb-2 pt-2 text-sm leading-6 text-gray-300">
                                                Sign in to save movies and watch with your {BRAND.planName}.
                                            </p>
                                            <Link
                                                to="/signin"
                                                onClick={() => setAccountOpen(false)}
                                                className="flex items-center gap-3 rounded px-3 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/5 hover:text-white"
                                            >
                                                <LogIn size={17} className="text-crown-muted" />
                                                Sign in
                                            </Link>
                                            <Link
                                                to="/join"
                                                onClick={() => setAccountOpen(false)}
                                                className="flex items-center gap-3 rounded px-3 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/5 hover:text-white"
                                            >
                                                <UserRound size={17} className="text-crown-muted" />
                                                Create an account
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {!isAuthenticated && (
                        <Link
                            to="/join"
                            className="ml-2 hidden rounded-md bg-crown-coral px-4 py-2 font-bold text-crown-ink hover:bg-crown-coral-hi md:block"
                        >
                            Get {BRAND.planName}
                        </Link>
                    )}
                </div>
            </div>

            {/* MOBILE MENU */}
            {mobileOpen && (
                <div className="bg-crown-ink px-3 pb-5 pt-2 lg:hidden">
                    <div className="flex flex-col gap-1">
                        {NAV_LINKS.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.end}
                                onClick={closeMobile}
                                className={({ isActive }) =>
                                    `rounded px-3 py-3 text-lg font-medium ${isActive
                                        ? "bg-crown-raised text-white"
                                        : "text-gray-300 hover:bg-white/5 hover:text-white"
                                    }`
                                }
                            >
                                {link.label}
                            </NavLink>
                        ))}

                        {!isAuthenticated && (
                            <Link
                                to="/join"
                                onClick={closeMobile}
                                className="mt-3 rounded-md bg-crown-coral px-4 py-3 text-center text-base font-bold text-crown-ink"
                            >
                                Get {BRAND.planName}
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;
