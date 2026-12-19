const asText = (value) =>
    (Array.isArray(value) ? value.filter(Boolean).join(", ") : value) || "";

// Credits and viewing details. Only facts we actually have are listed.
function MovieInfoPanel({ movie, genres, year, directors = [], producers = [], cast = [] }) {
    const rows = [
        [directors.length > 1 ? "Directors" : "Director", asText(directors)],
        ["Cast", asText(cast)],
        [producers.length > 1 ? "Producers" : "Producer", asText(producers)],
        ["Studio", movie?.studio || movie?.productionCompany],
        ["Genres", genres],
        ["Released", year],
        ["Running time", movie?.duration ? `${movie.duration} min` : ""],
        ["Language", asText(movie?.audioLanguages || movie?.languages || movie?.language)],
        ["Subtitles", asText(movie?.subtitles || movie?.subtitleLanguages)],
        ["Age rating", movie?.ageRating || movie?.contentRating],
        ["Content advisory", movie?.contentAdvisory],
    ].filter(([, value]) => value);

    if (rows.length === 0) return null;

    return (
        <dl className="grid max-w-[65ch] grid-cols-[auto_minmax(0,1fr)] gap-x-10 gap-y-4 text-lg">
            {rows.map(([label, value]) => (
                <div key={label} className="contents">
                    <dt className="text-crown-muted">{label}</dt>
                    <dd className="break-words text-crown-cream">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

export default MovieInfoPanel;
