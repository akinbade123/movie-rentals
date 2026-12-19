import { NavLink } from "react-router-dom";

function SidebarItem({ icon: Icon, label, to, onClick }) {
    return (
        <NavLink
            to={to}
            onClick={onClick}
            className={({ isActive }) =>
                `w-full flex items-center gap-3 px-4 py-3 rounded-md font-medium transition ${isActive
                    ? "bg-crown-raised text-white"
                    : "text-gray-300 hover:bg-crown-raised hover:text-white"
                }`
            }
        >
            <Icon size={20} />

            <span>{label}</span>
        </NavLink>
    );
}

export default SidebarItem;
