import { useCallback, useEffect, useRef, useState } from "react";
import { Bookmark, ChevronDown, LogIn, LogOut, Search, UserRound } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import Artwork from "./brand/Artwork";
import Logo from "./brand/Logo";
import { BRAND } from "../brand";
import useMovies from "../hooks/useMovies";
import { GENRES, movieMatchesGenre } from "../utils/genres";
import { getMoviePoster, getPosterSmall, searchMovies } from "../utils/movie";

const MAX_SUGGESTIONS = 5;

// Pages with a large picture at the top, which the bar sits over.
const PICTURE_PAGES = /^\/($|movies\/)/;
// Phones show the links on the main pages only, so movies get the full screen.
const MAIN_PAGES = ["/", "/genres", "/my-list", "/search"];

const hasToken = () => {
    try {
        return Boolean(localStorage.getItem("token"));
    } catch {
        return false;
    }
};

const pillClass = (isActive, isOpen = false) =>
    `flex h-10 items-center gap-1 rounded-full px-4 text-base font-semibold ${isActive
        ? "bg-white text-crown-ink"
        : isOpen
            ? "bg-white/15 text-white"
            : "text-gray-100 hover:bg-white/15 hover:text-white"
    }`;

const iconButton =
    "flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/15";

const panelClass = "rounded-lg bg-crown-raised shadow-xl shadow-crown-night";

const menuItem =
    "flex w-full items-center gap-3 rounded px-3 py-2.5 text-left font-medium text-gray-200 hover:bg-white/10 hover:text-white";

// Closes an open menu on an outside click or the Escape key.
const useDismiss = (ref, isOpen, close) => {
    useEffect(() => {
        if (!isOpen) return undefined;

        const handlePointer = (event) => {
            if (!ref.current?.contains(event.target)) close();
        };
        const handleKey = (event) => {
            if (event.key !== "Escape") return;
            close();
            ref.current?.querySelector("button")?.focus();
        };

        document.addEventListener("pointerdown", handlePointer);
        document.addEventListener("keydown", handleKey);

        return () => {
            document.removeEventListener("pointerdown", handlePointer);
            document.removeEventListener("keydown", handleKey);
        };
    }, [ref, isOpen, close]);
};

// Only genres that have movies, once the list is known.
function GenreLinks({ onChoose }) {
    const { movies } = useMovies();
    const filled = GENRES.filter((genre) =>
        movies.some((movie) => movieMatchesGenre(movie, genre))
    );

    return (
        <div className={`${panelClass} grid grid-cols-2 gap-x-2 p-3`}>
            <Link to="/genres" onClick={onChoose} className={`${menuItem} col-span-2 text-white`}>
                All genres
            </Link>
            {(filled.length > 0 ? filled : GENRES).map((genre) => (
                <Link
                    key={genre.slug}
                    to={`/genres?genre=${genre.slug}`}
                    onClick={onChoose}
                    className={menuItem}
                >
                    {genre.name}
                </Link>
            ))}
        </div>
    );
}

function MainLinks({ className }) {
    const { pathname } = useLocation();
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);
    const openedByHover = useRef(false);

    const close = useCallback(() => setIsOpen(false), []);
    useDismiss(menuRef, isOpen, close);

    return (
        <div className={`relative items-center gap-1 ${className}`}>
            <NavLink to="/" end className={({ isActive }) => pillClass(isActive)}>
                Home
            </NavLink>

            <div
                ref={menuRef}
                onPointerEnter={(event) => {
                    if (event.pointerType !== "mouse" || isOpen) return;
                    openedByHover.current = true;
                    setIsOpen(true);
                }}
                onPointerLeave={(event) => {
                    if (event.pointerType === "mouse") close();
                }}
            >
                <button
                    type="button"
                    onClick={() => {
                        // Pointing already opened it, so this click shouldn't close it.
                        const keepOpen = openedByHover.current;
                        openedByHover.current = false;
                        setIsOpen((open) => !open || keepOpen);
                    }}
                    aria-expanded={isOpen}
                    className={pillClass(pathname === "/genres", isOpen)}
                >
                    Movies
                    <ChevronDown size={18} className={isOpen ? "rotate-180" : ""} />
                </button>

                {isOpen && (
                    // The padding joins the menu to the button for the mouse.
                    <div className="absolute left-0 top-full w-[min(calc(100vw-1.5rem),28rem)] pt-3">
                        <GenreLinks onChoose={close} />
                    </div>
                )}
            </div>

            <NavLink to="/my-list" className={({ isActive }) => pillClass(isActive)}>
                My List
            </NavLink>
        </div>
    );
}

// Search box with matching movies as you type.
function SearchPanel({ onClose }) {
    const navigate = useNavigate();
    const { movies } = useMovies();
    const [text, setText] = useState("");

    const query = text.trim();
    const matches = query ? searchMovies(movies, query).slice(0, MAX_SUGGESTIONS) : [];

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!query) return;

        onClose();
        navigate(`/search?q=${encodeURIComponent(query)}`);
    };

    return (
        <div className={`${panelClass} absolute inset-x-3 top-14 z-10 p-2 sm:left-auto sm:right-0 sm:top-full sm:mt-3 sm:w-96`}>
            <form onSubmit={handleSubmit} role="search" className="flex items-center gap-2 pl-3">
                <input
                    type="search"
                    aria-label="Search movies"
                    placeholder="Title, genre or director"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    autoFocus
                    className="h-11 w-full min-w-0 bg-transparent text-base text-white outline-none! placeholder:text-gray-400"
                />
                <button
                    type="submit"
                    className="h-10 rounded-md bg-crown-coral px-4 font-bold text-crown-ink hover:bg-crown-coral-hi"
                >
                    Search
                </button>
            </form>

            {matches.length > 0 && (
                <ul className="mt-2">
                    {matches.map((movie) => (
                        <li key={movie._id || movie.id}>
                            <Link
                                to={`/movies/${movie._id || movie.id}`}
                                onClick={onClose}
                                className={menuItem}
                            >
                                <span className="block h-14 w-10 shrink-0 overflow-hidden rounded-sm">
                                    <Artwork
                                        src={getPosterSmall(movie)}
                                        fallbackSrc={getMoviePoster(movie)}
                                        blur={movie.posterBlur}
                                        title={movie.title}
                                        alt=""
                                        showTitle={false}
                                    />
                                </span>
                                <span className="line-clamp-2 min-w-0">{movie.title}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function Navbar() {
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const [isAuthenticated, setIsAuthenticated] = useState(hasToken);
    const [accountOpen, setAccountOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(() => window.scrollY > 8);

    const accountRef = useRef(null);
    const searchRef = useRef(null);

    const closeAccount = useCallback(() => setAccountOpen(false), []);
    const closeSearch = useCallback(() => setSearchOpen(false), []);
    useDismiss(accountRef, accountOpen, closeAccount);
    useDismiss(searchRef, searchOpen, closeSearch);

    // Keep the signed-in state in sync with login/logout elsewhere.
    useEffect(() => {
        const sync = () => setIsAuthenticated(hasToken());
        const events = ["storage", "auth-change", "login-success"];

        events.forEach((name) => window.addEventListener(name, sync));
        return () => events.forEach((name) => window.removeEventListener(name, sync));
    }, []);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 8);

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const handleSignOut = () => {
        localStorage.removeItem("token");
        setIsAuthenticated(false);
        closeAccount();
        window.dispatchEvent(new Event("auth-change"));
        navigate("/signin");
    };

    const isClear = PICTURE_PAGES.test(pathname) && !isScrolled;

    return (
        <nav
            aria-label="Main"
            className={`fixed left-0 top-0 z-[100] w-full text-white transition-colors duration-200 ${isClear ? "bg-transparent" : "bg-crown-ink"}`}
        >
            {/* Keeps the links readable over bright pictures */}
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-[150%] bg-linear-to-b from-crown-ink from-15% via-crown-ink/70 via-50% to-transparent transition-opacity duration-200 ${isClear ? "opacity-100" : "opacity-0"}`}
            />

            <div className="mx-auto flex h-14 w-full max-w-[1800px] items-center justify-between gap-3 px-4 sm:px-6 lg:h-16 lg:px-12">
                <div className="flex min-w-0 items-center gap-8">
                    <Link to="/" aria-label={`${BRAND.name} home`} className="flex items-center">
                        <Logo />
                    </Link>
                    <MainLinks className="hidden lg:flex" />
                </div>

                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                    <div ref={searchRef} className="sm:relative">
                        <button
                            type="button"
                            onClick={() => setSearchOpen((open) => !open)}
                            className={iconButton}
                            aria-label="Search movies"
                            aria-expanded={searchOpen}
                        >
                            <Search size={22} />
                        </button>

                        {searchOpen && <SearchPanel onClose={closeSearch} />}
                    </div>

                    <div ref={accountRef} className="relative z-10">
                        <button
                            type="button"
                            onClick={() => setAccountOpen((open) => !open)}
                            className="flex h-10 items-center gap-1 rounded-full px-1 hover:bg-white/15"
                            aria-label="Open account menu"
                            aria-expanded={accountOpen}
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-crown-line">
                                <UserRound size={18} />
                            </span>
                            <ChevronDown size={18} className={`hidden lg:block ${accountOpen ? "rotate-180" : ""}`} />
                        </button>

                        {accountOpen && (
                            <div className={`${panelClass} absolute right-0 top-full z-10 mt-3 w-64 p-2`}>
                                {isAuthenticated ? (
                                    <>
                                        <Link to="/my-list" onClick={closeAccount} className={menuItem}>
                                            <Bookmark size={18} className="text-crown-muted" />
                                            My List
                                        </Link>
                                        <button type="button" onClick={handleSignOut} className={menuItem}>
                                            <LogOut size={18} className="text-crown-muted" />
                                            Sign out
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <p className="px-3 py-2 leading-6 text-gray-300">
                                            Sign in to save movies and watch with your {BRAND.planName}.
                                        </p>
                                        <Link to="/signin" onClick={closeAccount} className={menuItem}>
                                            <LogIn size={18} className="text-crown-muted" />
                                            Sign in
                                        </Link>
                                        <Link to="/join" onClick={closeAccount} className={menuItem}>
                                            <UserRound size={18} className="text-crown-muted" />
                                            Create an account
                                        </Link>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {!isAuthenticated && (
                        <Link
                            to="/join"
                            className="ml-1 hidden rounded-md bg-crown-coral px-4 py-2 font-bold text-crown-ink hover:bg-crown-coral-hi sm:block"
                        >
                            Get {BRAND.planName}
                        </Link>
                    )}
                </div>
            </div>

            {MAIN_PAGES.includes(pathname) && (
                <div className="px-3 pb-2 sm:px-5 lg:hidden">
                    <MainLinks className="flex" />
                </div>
            )}
        </nav>
    );
}

export default Navbar;
