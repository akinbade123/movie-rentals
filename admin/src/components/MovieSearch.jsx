import { Search } from "lucide-react";

function MovieSearch({ search, setSearch }) {
    return (
        <div className="relative w-full max-w-md">
            <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search movies..."
                className="w-full h-11 bg-crown-raised border border-crown-line rounded-md pl-10 pr-4 text-sm text-white placeholder-gray-500 outline-none focus:border-crown-coral transition"
            />
        </div>
    );
}

export default MovieSearch;