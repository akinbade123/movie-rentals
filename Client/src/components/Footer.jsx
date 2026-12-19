import { Link } from "react-router-dom";

import Logo from "./brand/Logo";
import { BRAND } from "../brand";

const LINKS = [
    { to: "/", label: "Home" },
    { to: "/genres", label: "Browse" },
    { to: "/my-list", label: "My List" },
    { to: "/signin", label: "Sign in" },
];

function Footer() {
    return (
        <footer className="mt-16 bg-crown-night">
            <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-12">
                <div>
                    <Logo />
                    <p className="mt-2 text-sm text-crown-muted">
                        © {new Date().getFullYear()} {BRAND.name}
                    </p>
                </div>
                <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-3">
                    {LINKS.map((link) => (
                        <Link key={link.to} to={link.to} className="text-gray-300 hover:text-white">
                            {link.label}
                        </Link>
                    ))}
                </nav>
            </div>
        </footer>
    );
}

export default Footer;
