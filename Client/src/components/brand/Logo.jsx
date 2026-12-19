import { useId } from "react";

import { BRAND } from "../../brand";

// Crown mark, drawn inline so it needs no image file.
// Each instance needs its own gradient id: if two SVGs share one and the
// first is hidden (display:none), browsers can't paint the others.
export function CrownMark({ className = "h-7 w-7" }) {
    const gradientId = `crown-gold-${useId().replace(/:/g, "")}`;
    const fill = `url(#${gradientId})`;

    return (
        <svg
            viewBox="0 0 32 32"
            aria-hidden="true"
            className={className}
        >
            <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ffe08a" />
                    <stop offset="0.55" stopColor="#f5b81c" />
                    <stop offset="1" stopColor="#e0603e" />
                </linearGradient>
            </defs>
            <path
                d="M4 11.5 9.5 16 16 6l6.5 10L28 11.5 25.5 24h-19L4 11.5Z"
                fill={fill}
            />
            <rect x="6.5" y="25.5" width="19" height="3" rx="1.2" fill={fill} />
            <circle cx="16" cy="5" r="2" fill="#ffe08a" />
            <circle cx="3.6" cy="10.6" r="1.7" fill="#f5b81c" />
            <circle cx="28.4" cy="10.6" r="1.7" fill="#f5b81c" />
            <circle cx="16" cy="18" r="2" fill="#0d0907" opacity="0.55" />
        </svg>
    );
}

// Full wordmark: crown + "CrownMovie".
function Logo({ className = "", size = "md" }) {
    const text = size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-xl";
    const mark = size === "lg" ? "h-10 w-10" : size === "sm" ? "h-6 w-6" : "h-7 w-7";
    const [first, ...rest] = BRAND.name.split(/(?=[A-Z])/);

    return (
        <span className={`inline-flex items-center gap-2 ${className}`}>
            <CrownMark className={mark} />
            <span className={`font-display font-extrabold tracking-tight ${text}`}>
                <span className="text-crown-cream">{first}</span>
                <span className="text-gold-gradient">{rest.join("")}</span>
            </span>
        </span>
    );
}

export default Logo;
