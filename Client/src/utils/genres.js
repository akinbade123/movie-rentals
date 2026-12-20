// Genres people can browse, shared by the menu and the genre page.
export const GENRES = [
    {
        name: "Action and adventure",
        slug: "action-and-adventure",
    },
    {
        name: "Comedy",
        slug: "comedy",
    },
    {
        name: "Documentary",
        slug: "documentary",
    },
    {
        name: "Drama",
        slug: "drama",
    },
    {
        name: "Fantasy",
        slug: "fantasy",
    },
    {
        name: "Horror",
        slug: "horror",
    },
    {
        name: "Kids",
        slug: "kids",
    },
    {
        name: "Mystery and thrillers",
        slug: "mystery-and-thrillers",
    },
    {
        name: "Romance",
        slug: "romance",
    },
    {
        name: "Science fiction",
        slug: "science-fiction",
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
