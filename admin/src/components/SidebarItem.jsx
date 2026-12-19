import { NavLink } from "react-router-dom";

function SidebarItem({ icon: Icon, label, to, onClick }) {
    return (
        <NavLink
            to={to}
            onClick={onClick}
            className={({ isActive }) =>
                `w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition ${isActive
                    ? "bg-[#f5b81c] text-crown-ink shadow-lg shadow-crown-gold/20"
                    : "text-gray-300 hover:bg-[#2a2018] hover:text-white"
                }`
            }
        >
            <Icon size={20} />

            <span>{label}</span>
        </NavLink>
    );
}

export default SidebarItem;
