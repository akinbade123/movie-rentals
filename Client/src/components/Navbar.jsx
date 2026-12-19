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
    `relative rounded-full px-4 py-2 text-sm font-semibold transition ${isActive
        ? "bg-crown-gold/15 text-crown-gold"
        : "text-gray-300 hover:bg-white/5 hover:text-white"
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
        <nav className="fixed left-0 top-0 z-[100] w-full border-b border-white/5 bg-crown-ink/85 text-white backdrop-blur-xl">
            <div className="mx-auto flex h-12 w-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:h-14 sm:px-5 lg:h-16 lg:px-8">
                {/* LEFT */}
                <div className="flex min-w-0 items-center gap-2 lg:gap-8">
                    <button
                        type="button"
                        onClick={() => setMobileOpen((open) => !open)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-gray-200 transition hover:bg-white/10 lg:hidden"
                        aria-label="Toggle navigation menu"
                        aria-expanded={mobileOpen}
                    >
                        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>

                    <Link to="/" aria-label={`${BRAND.name} home`} className="transition hover:opacity-90">
                        <Logo />
                    </Link>

                    <div className="hidden items-center gap-1 lg:flex">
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
                            className="flex h-9 w-9 items-center justify-center rounded-full text-gray-200 transition hover:bg-white/10 hover:text-white sm:h-10 sm:w-10"
                            aria-label="Search movies"
                            aria-expanded={searchOpen}
                        >
                            <Search size={20} />
                        </button>

                        {searchOpen && (
                            <form
                                onSubmit={handleSearch}
                                className="absolute right-0 top-full z-[130] mt-3 flex w-[min(90vw,340px)] items-center gap-2 rounded-2xl border border-crown-line bg-crown-surface px-4 py-3 shadow-2xl shadow-black/50"
                            >
                                <Search size={18} className="shrink-0 text-crown-gold" />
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
                                    className="rounded-full bg-crown-gold px-3 py-1 text-xs font-bold text-crown-ink transition hover:bg-crown-gold-hi"
                                >
                                    Go
                                </button>
                            </form>
                        )}
                    </div>

                    {/* ACCOUNT */}
                    <div ref={accountRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setAccountOpen((open) => !open)}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-crown-line bg-crown-raised text-crown-gold transition hover:border-crown-gold/60 sm:h-10 sm:w-10"
                            aria-label="Open account menu"
                            aria-expanded={accountOpen}
                        >
                            <UserRound size={18} />
                        </button>

                        {accountOpen && (
                            <div className="absolute right-0 top-full z-[125] mt-3 w-64 overflow-hidden rounded-2xl border border-crown-line bg-crown-surface shadow-2xl shadow-black/60">
                                <div className="kente-stripe h-1 w-full" />
                                <div className="p-2">
                                    {isAuthenticated ? (
                                        <>
                                            <Link
                                                to="/my-list"
                                                onClick={() => setAccountOpen(false)}
                                                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/5 hover:text-white"
                                            >
                                                <Bookmark size={17} className="text-crown-gold" />
                                                My List
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={handleSignOut}
                                                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-gray-200 transition hover:bg-white/5 hover:text-white"
                                            >
                                                <LogOut size={17} className="text-crown-clay" />
                                                Sign out
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <p className="px-3 pb-2 pt-2 text-xs text-gray-400">
                                                Sign in to save movies and watch with your {BRAND.planName}.
                                            </p>
                                            <Link
                                                to="/signin"
                                                onClick={() => setAccountOpen(false)}
                                                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/5 hover:text-white"
                                            >
                                                <LogIn size={17} className="text-crown-gold" />
                                                Sign in
                                            </Link>
                                            <Link
                                                to="/join"
                                                onClick={() => setAccountOpen(false)}
                                                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/5 hover:text-white"
                                            >
                                                <UserRound size={17} className="text-crown-leaf" />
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
                            className="ml-1 hidden rounded-full bg-crown-gold px-5 py-2.5 text-sm font-bold text-crown-ink shadow-lg shadow-crown-gold/20 transition hover:bg-crown-gold-hi active:scale-95 md:block"
                        >
                            Get {BRAND.planName}
                        </Link>
                    )}
                </div>
            </div>

            <div className="kente-stripe h-[3px] w-full opacity-80" />

            {/* MOBILE MENU */}
            {mobileOpen && (
                <div className="border-t border-white/5 bg-crown-ink px-3 pb-4 pt-3 lg:hidden">
                    <div className="flex flex-col gap-1">
                        {NAV_LINKS.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.end}
                                onClick={closeMobile}
                                className={({ isActive }) =>
                                    `rounded-xl px-4 py-3 text-sm font-semibold transition ${isActive
                                        ? "bg-crown-gold/15 text-crown-gold"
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
                                className="mt-2 rounded-xl bg-crown-gold px-4 py-3 text-center text-sm font-bold text-crown-ink"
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
