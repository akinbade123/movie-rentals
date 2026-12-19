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
                className="w-full h-11 bg-[#2a2018] border border-[#3d2f24] rounded-md pl-10 pr-4 text-sm text-white placeholder-gray-500 outline-none focus:border-[#f5b81c] transition"
            />
        </div>
    );
}

export default MovieSearch;