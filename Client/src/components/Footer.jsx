import { Link } from "react-router-dom";

import Logo from "./brand/Logo";
import { BRAND } from "../brand";

function Footer() {
    return (
        <footer className="mt-10 border-t border-white/5 bg-crown-night/80">
            <div className="kente-stripe h-1 w-full opacity-70" />
            <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between lg:px-10">
                <div className="max-w-sm">
                    <Logo />
                    <p className="mt-3 text-sm leading-6 text-gray-400">
                        {BRAND.tagline} African and world cinema, streaming whenever you are ready.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-10 text-sm">
                    <div>
                        <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-crown-gold">Watch</p>
                        <ul className="space-y-2 text-gray-300">
                            <li><Link className="hover:text-white" to="/">Home</Link></li>
                            <li><Link className="hover:text-white" to="/genres">Browse genres</Link></li>
                            <li><Link className="hover:text-white" to="/my-list">My List</Link></li>
                        </ul>
                    </div>
                    <div>
                        <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-crown-gold">Account</p>
                        <ul className="space-y-2 text-gray-300">
                            <li><Link className="hover:text-white" to="/signin">Sign in</Link></li>
                            <li><Link className="hover:text-white" to="/join">Get {BRAND.planName}</Link></li>
                        </ul>
                    </div>
                </div>
            </div>
            <p className="border-t border-white/5 px-4 py-5 text-center text-xs text-gray-500">
                © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
            </p>
        </footer>
    );
}

export default Footer;
