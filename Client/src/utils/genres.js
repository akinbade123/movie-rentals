// Genres people can browse, shared by the menu and the genre page.
// `glow` is the colour of the genre's card.
export const GENRES = [
    {
        name: "Action and adventure",
        slug: "action-and-adventure",
        glow: "#1f6f94",
    },
    {
        name: "Comedy",
        slug: "comedy",
        glow: "#85761f",
    },
    {
        name: "Documentary",
        slug: "documentary",
        glow: "#23807a",
    },
    {
        name: "Drama",
        slug: "drama",
        glow: "#9c3a35",
    },
    {
        name: "Fantasy",
        slug: "fantasy",
        glow: "#6039a8",
    },
    {
        name: "Horror",
        slug: "horror",
        glow: "#23763a",
    },
    {
        name: "Kids",
        slug: "kids",
        glow: "#a35a24",
    },
    {
        name: "Mystery and thrillers",
        slug: "mystery-and-thrillers",
        glow: "#3557b5",
    },
    {
        name: "Romance",
        slug: "romance",
        glow: "#a12f6c",
    },
    {
        name: "Science fiction",
        slug: "science-fiction",
        glow: "#6b7690",
    },
];

// Normalize genre names so small differences in spelling
// or punctuation do not prevent a movie from matching.
const normalizeGenre = (value = "") =>
    String(value)
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]/g, "");

// Alternative names that may be used in your database.
const genreAliases = {
    "action-and-adventure": ["action", "adventure"],
    "mystery-and-thrillers": ["mystery", "thriller", "thrillers"],
    "science-fiction": ["sci-fi", "scifi"],
    kids: ["family", "children"],
};

const getMovieGenres = (movie) => {
    if (Array.isArray(movie.genres)) {
        return movie.genres
            .map((genre) =>
                typeof genre === "string"
                    ? genre
                    : genre?.name || ""
            )
            .filter(Boolean);
    }

    if (movie.genre) {
        if (typeof movie.genre === "string") {
            return [movie.genre];
        }

        if (movie.genre.name) {
            return [movie.genre.name];
        }
    }

    return [];
};

export const movieMatchesGenre = (movie, selectedGenre) => {
    const movieGenres = getMovieGenres(movie).map(normalizeGenre);

    const selectedName = normalizeGenre(selectedGenre.name);
    const selectedSlug = normalizeGenre(selectedGenre.slug);

    const aliases = (
        genreAliases[selectedGenre.slug] || []
    ).map(normalizeGenre);

    return movieGenres.some((movieGenre) => {
        return (
            movieGenre === selectedName ||
            movieGenre === selectedSlug ||
            aliases.includes(movieGenre)
        );
    });
};
