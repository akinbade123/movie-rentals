import { Link } from "react-router-dom";

import Artwork from "./brand/Artwork";
import { getMoviePoster, getPosterSmall } from "../utils/movie";

// Responsive grid of posters linking to each movie's page.
function MovieGrid({ movies = [] }) {
    return (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {movies.map((movie) => {
                const id = movie._id || movie.id;
                const genre = (movie.genres || [])
                    .map((item) => (typeof item === "string" ? item : item?.name))
                    .find(Boolean);

                return (
                    <Link key={id} to={`/movies/${id}`} className="group block">
                        <div className="aspect-[2/3] overflow-hidden rounded bg-crown-surface outline-offset-4 outline-crown-coral group-hover:outline-2">
                            <Artwork
                                src={getPosterSmall(movie)}
                                fallbackSrc={getMoviePoster(movie)}
                                blur={movie.posterBlur}
                                title={movie.title}
                            />
                        </div>
                        <h3 className="mt-3 line-clamp-2 font-semibold leading-snug text-crown-cream">
                            {movie.title}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-sm text-crown-muted">
                            {[genre, movie.releaseYear].filter(Boolean).join(", ")}
                        </p>
                    </Link>
                );
            })}
        </div>
    );
}

export default MovieGrid;
