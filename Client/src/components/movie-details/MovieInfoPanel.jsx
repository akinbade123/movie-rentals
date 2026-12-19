import { useState } from "react";

const cardClass =
    "min-w-0 rounded-[10px] border border-[#4b3f36] bg-[#1d160f] p-4";

const cardHeading = "mb-2 text-[15px] font-bold text-white";

const cardText = "text-[14px] leading-[21px] text-[#c9b8a6]";

const moreButton =
    "mt-0.5 text-[14px] text-[#c9b8a6] underline underline-offset-2 transition hover:text-white";

// Detail cards shown below the movie hero: overview, credits,
// content advisory, audio languages and subtitles.
function MovieInfoPanel({
    movie,
    genres = [],
    year,
    directors = [],
    producers = [],
    cast = [],
}) {
    const [showDescription, setShowDescription] = useState(false);
    const [showAudio, setShowAudio] = useState(false);
    const [showSubtitles, setShowSubtitles] = useState(false);

    const audioLanguages =
        movie?.audioLanguages ||
        movie?.languages ||
        movie?.language ||
        "Audio language information is not available.";

    const subtitleLanguages =
        movie?.subtitles ||
        movie?.subtitleLanguages ||
        "Subtitle information is not available.";

    return (
        <section className="w-full bg-[#0d0907] px-3 py-5 text-white sm:px-6 lg:px-13 lg:py-6.75">
            <div className="grid grid-cols-1 items-start gap-3.75 lg:grid-cols-[1.55fr_1fr]">
                <div className="flex min-w-0 flex-col gap-3.75">
                    <article className={cardClass}>
                        <h2 className={cardHeading}>
                            {movie.title}
                        </h2>

                        <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            {genres.map((genre, index) => (
                                <span
                                    key={`${genre}-${index}`}
                                    className="flex items-center gap-2"
                                >
                                    <span
                                        className={
                                            index === 0
                                                ? "font-semibold underline underline-offset-2"
                                                : "text-[#c9b8a6] underline underline-offset-2"
                                        }
                                    >
                                        {genre}
                                    </span>

                                    {index < genres.length - 1 && (
                                        <span className="text-[#8c7d70]">•</span>
                                    )}
                                </span>
                            ))}
                        </div>

                        <div className="mb-2 flex flex-wrap items-center gap-3 text-[11px] text-[#c9b8a6]">
                            {movie.rating != null && movie.rating !== "" && (
                                <span>IMDb {movie.rating}</span>
                            )}

                            {year && <span>{year}</span>}

                            {movie.duration && (
                                <span>{movie.duration} min</span>
                            )}

                            {["Dolby Vision", "HDR", "UHD"].map((tag) => (
                                <span
                                    key={tag}
                                    className="rounded-xs bg-[#2a2018] px-1.5 py-0.5 text-[8px] font-bold text-white"
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>

                        <p
                            className={`${cardText
                                } ${showDescription ? "" : "line-clamp-3"}`}
                        >
                            {movie.description || "No description is available for this movie yet."}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                setShowDescription((current) => !current)
                            }
                            className={moreButton}
                        >
                            {showDescription ? "Less" : "More"}
                        </button>
                    </article>

                    <article className={cardClass}>
                        <h2 className={cardHeading}>
                            Creators and Cast
                        </h2>

                        <div className="space-y-4 text-[14px]">
                            <div className="grid grid-cols-[78px_minmax(0,1fr)] gap-3">
                                <span className="font-semibold">Directors</span>
                                <div className="wrap-break-words">
                                    {directors.length
                                        ? directors.join(", ")
                                        : <span className="text-[#c9b8a6]">Not available</span>}
                                </div>
                            </div>

                            <div className="grid grid-cols-[78px_minmax(0,1fr)] gap-3">
                                <span className="font-semibold">Producers</span>
                                <div className="wrap-break-words">
                                    {producers.length
                                        ? producers.join(", ")
                                        : <span className="text-[#c9b8a6]">Not available</span>}
                                </div>
                            </div>

                            <div className="grid grid-cols-[78px_minmax(0,1fr)] gap-3">
                                <span className="font-semibold">Cast</span>
                                <div className="wrap-break-words">
                                    {cast.length
                                        ? cast.join(", ")
                                        : <span className="text-[#c9b8a6]">Not available</span>}
                                </div>
                            </div>

                            <div className="grid grid-cols-[78px_minmax(0,1fr)] gap-3">
                                <span className="font-semibold">Studio</span>
                                <span className="wrap-break-words text-[#c9b8a6]">
                                    {movie.studio || movie.productionCompany || "Not available"}
                                </span>
                            </div>
                        </div>
                    </article>
                </div>

                <div className="flex min-w-0 flex-col gap-3.75">
                    <article className={cardClass}>
                        <h2 className={cardHeading}>
                            Content advisory
                        </h2>

                        <div className="mb-2 flex items-center gap-2">
                            <span className="rounded-xs bg-[#2a2018] px-1.5 py-0.5 text-[9px] font-bold">
                                {movie.ageRating || movie.contentRating || "NR"}
                            </span>

                            <span className="rounded-xs bg-[#2a2018] px-1.5 py-0.5 text-[10px]">
                                !
                            </span>
                        </div>

                        <p className={cardText}>
                            {movie.contentAdvisory || "Content advisory information is not available for this movie."}
                        </p>
                    </article>

                    <article className={cardClass}>
                        <h2 className={cardHeading}>
                            Audio languages
                        </h2>

                        <div className="mb-2 flex items-center gap-2">
                            <span className="rounded-xs bg-[#2a2018] px-1.5 py-0.5 text-[9px] font-bold">
                                5.1
                            </span>

                            <span className="rounded-xs bg-[#2a2018] px-1.5 py-0.5 text-[9px] font-bold">
                                AD
                            </span>
                        </div>

                        <p
                            className={`${cardText
                                } ${showAudio ? "" : "line-clamp-3"}`}
                        >
                            {Array.isArray(audioLanguages)
                                ? audioLanguages.join(", ")
                                : audioLanguages}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                setShowAudio((current) => !current)
                            }
                            className={moreButton}
                        >
                            {showAudio ? "Less" : "More"}
                        </button>
                    </article>

                    <article className={cardClass}>
                        <h2 className={cardHeading}>
                            Subtitles
                        </h2>

                        <div className="mb-2">
                            <span className="rounded-xs bg-[#2a2018] px-1.5 py-0.5 text-[9px]">
                                CC
                            </span>
                        </div>

                        <p
                            className={`${cardText
                                } ${showSubtitles ? "" : "line-clamp-3"}`}
                        >
                            {Array.isArray(subtitleLanguages)
                                ? subtitleLanguages.join(", ")
                                : subtitleLanguages}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                setShowSubtitles((current) => !current)
                            }
                            className={moreButton}
                        >
                            {showSubtitles ? "Less" : "More"}
                        </button>
                    </article>
                </div>
            </div>
        </section>
    );
}

export default MovieInfoPanel;
