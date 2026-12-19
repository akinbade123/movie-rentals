import {
    Bell,
    ChevronRight,
    UserCircle,
    Menu,
} from "lucide-react";
import { useLocation } from "react-router-dom";

const PAGE_NAMES = {
    "/dashboard": "Dashboard",
    "/movies": "Movies",
    "/genres": "Genres",
    "/users": "Users",
    "/watchlists": "Watchlists",
};

function Topbar({ setIsOpen }) {
    const { pathname } = useLocation();

    return (
        <header className="w-full min-h-16 border-b border-crown-line flex items-center justify-between gap-3 px-1 py-3">

            {/* Left side */}
            <div className="flex items-center gap-3 min-w-0">

                {/* Mobile menu */}
                <button
                    onClick={() => setIsOpen(true)}
                    className="lg:hidden flex items-center justify-center w-9 h-9 rounded-md text-gray-400 hover:text-white hover:bg-crown-raised transition shrink-0"
                >
                    <Menu size={22} />
                </button>

                {/* Breadcrumb (the page itself shows the big heading) */}
                <nav aria-label="Breadcrumb" className="min-w-0 flex items-center gap-2 text-sm">
                    <span className="text-gray-500">Admin</span>
                    <ChevronRight size={14} className="text-gray-600 shrink-0" />
                    <span className="font-semibold text-crown-coral truncate">
                        {PAGE_NAMES[pathname] || "Dashboard"}
                    </span>
                </nav>

            </div>

            {/* Right side */}
            <div className="flex items-center gap-2 sm:gap-4 shrink-0">

                {/* Notification */}
                <button
                    type="button"
                    aria-label="Notifications"
                    className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-md text-gray-400 hover:text-white hover:bg-crown-raised transition"
                >
                    <Bell size={19} />

                    <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-crown-coral rounded-full" />
                </button>

                {/* Divider */}
                <div className="hidden sm:block h-8 w-px bg-crown-line" />

                {/* Admin */}
                <div className="flex items-center gap-2">

                    <UserCircle
                        size={30}
                        className="text-gray-400"
                    />

                    <div className="hidden lg:block">
                        <p className="text-sm font-medium text-white">
                            Admin
                        </p>

                        <p className="text-xs text-gray-500">
                            Administrator
                        </p>
                    </div>

                </div>

            </div>

        </header>
    );
}

export default Topbar;