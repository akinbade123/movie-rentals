import { Star } from "lucide-react";
import { Link } from "react-router-dom";

import Artwork from "./brand/Artwork";
import { API_ORIGIN } from "../config";

const mediaUrl = (path) => {
    if (!path || typeof path !== "string") return "";
    if (/^(https?:\/\/|data:|blob:)/i.test(path)) return path;
    return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
};

// Responsive grid of poster cards linking to each movie's page.
function MovieGrid({ movies = [] }) {
    return (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {movies.map((movie) => {
                const id = movie._id || movie.id;
                const genres = (movie.genres || [])
                    .map((genre) => (typeof genre === "string" ? genre : genre?.name))
                    .filter(Boolean)
                    .slice(0, 2)
                    .join(" · ");

                return (
                    <Link
                        key={id}
                        to={`/movies/${id}`}
                        className="group block rounded-2xl focus-visible:outline-offset-4"
                    >
                        <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/5 bg-crown-surface shadow-lg shadow-black/40 transition duration-300 group-hover:-translate-y-1 group-hover:border-crown-gold/40 group-hover:shadow-crown-gold/10">
                            <Artwork
                                src={mediaUrl(movie.poster || movie.backdrop)}
                                title={movie.title}
                                imgClassName="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                            {movie.rating != null && movie.rating !== "" && (
                                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-crown-ink/80 px-2 py-0.5 text-xs font-bold text-crown-gold backdrop-blur">
                                    <Star size={11} fill="currentColor" />
                                    {movie.rating}
                                </span>
                            )}
                        </div>
                        <h3 className="mt-3 line-clamp-1 text-sm font-semibold text-white group-hover:text-crown-gold">
                            {movie.title}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-xs text-gray-400">
                            {[movie.releaseYear, genres].filter(Boolean).join(" · ")}
                        </p>
                    </Link>
                );
            })}
        </div>
    );
}

export default MovieGrid;
