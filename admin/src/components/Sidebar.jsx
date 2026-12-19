import {
    LayoutDashboard,
    Film,
    Tags,
    Users,
    Bookmark,
    LogOut,
    X,
} from "lucide-react";

import SidebarItem from "./SidebarItem";
import Logo from "./brand/Logo";

const NAV_ITEMS = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/movies", label: "Movies", icon: Film },
    { to: "/genres", label: "Genres", icon: Tags },
    { to: "/users", label: "Users", icon: Users },
    { to: "/watchlists", label: "Watchlists", icon: Bookmark },
];

function Sidebar({ isOpen, setIsOpen, setIsLoggedIn }) {
    const handleLogout = () => {
        localStorage.removeItem("token");
        setIsLoggedIn(false);
    };

    const closeSidebar = () => setIsOpen(false);

    return (
        <>
            {isOpen && (
                <div
                    onClick={() => setIsOpen(false)}
                    className="fixed inset-0 bg-black/60 z-40 lg:hidden"
                />
            )}

            <aside
                className={`
          fixed
          top-0
          left-0
          z-50
          w-64
          h-screen
          bg-[#1d160f]
          text-white
          border-r border-[#3d2f24]
          p-5
          flex
          flex-col
          transition-transform
          duration-300
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
            >
                <div className="kente-stripe absolute inset-x-0 top-0 h-1" aria-hidden="true" />

                <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="lg:hidden absolute right-2 top-3 flex items-center justify-center w-8 h-8 rounded-md text-gray-400 hover:text-white hover:bg-[#2a2018] transition"
                    aria-label="Close sidebar"
                >
                    <X size={20} />
                </button>

                <div className="mb-10 mt-2 overflow-hidden">
                    <Logo />

                    <p className="text-xs text-gray-500 mt-2">
                        Movie management
                    </p>
                </div>

                <nav className="space-y-2">
                    {NAV_ITEMS.map((item) => (
                        <SidebarItem
                            key={item.to}
                            to={item.to}
                            label={item.label}
                            icon={item.icon}
                            onClick={closeSidebar}
                        />
                    ))}
                </nav>

                <div className="mt-auto pt-6 border-t border-[#3d2f24]">
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-md text-gray-300 hover:bg-[#2a2018] hover:text-white transition text-left"
                    >
                        <LogOut size={20} />

                        <span>Logout</span>
                    </button>
                </div>
            </aside>
        </>
    );
}

export default Sidebar;