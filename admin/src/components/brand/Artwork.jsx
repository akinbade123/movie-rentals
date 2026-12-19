import { useState } from "react";

import { CrownMark } from "./Logo";

const PALETTES = [
    ["#7b2d26", "#e0a33c"],
    ["#1d3b2a", "#c9a227"],
    ["#5c2a4a", "#e27d60"],
    ["#3d2c1e", "#d18a0c"],
    ["#2b193d", "#f0a818"],
    ["#0b3d2e", "#2f9e6b"],
    ["#4a1c1c", "#e0603e"],
    ["#33200a", "#f5b81c"],
];

const pickPalette = (seed = "") => {
    let hash = 0;
    for (const char of String(seed)) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    return PALETTES[Math.abs(hash) % PALETTES.length];
};

// Poster image that falls back to a branded placeholder when the source is
// missing or fails to load (same look as the customer site).
function Artwork({ src, title = "", showTitle = true, className = "h-full w-full object-cover" }) {
    const [failedSrc, setFailedSrc] = useState(null);

    if (src && failedSrc !== src) {
        return (
            <img
                src={src}
                alt={title}
                loading="lazy"
                onError={() => setFailedSrc(src)}
                className={className}
            />
        );
    }

    const [from, to] = pickPalette(title);

    return (
        <div
            className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden"
            style={{ background: `linear-gradient(150deg, ${from}, ${to})` }}
        >
            <div className="adire-pattern absolute inset-0 opacity-70" />
            <CrownMark className="relative h-1/4 max-h-9 w-1/4 max-w-9 opacity-90" />
            {showTitle && title && (
                <p className="relative mt-2 line-clamp-2 px-3 text-center font-display text-sm font-bold leading-snug text-white drop-shadow">
                    {title}
                </p>
            )}
        </div>
    );
}

export default Artwork;
