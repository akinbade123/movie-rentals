import { useId } from "react";

// Crown mark, drawn inline. Each instance gets its own gradient id so
// hidden copies (e.g. a closed mobile sidebar) don't break the others.
export function CrownMark({ className = "h-7 w-7" }) {
    const gradientId = `crown-gold-${useId().replace(/:/g, "")}`;
    const fill = `url(#${gradientId})`;

    return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
            <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ffe08a" />
                    <stop offset="0.55" stopColor="#f5b81c" />
                    <stop offset="1" stopColor="#e0603e" />
                </linearGradient>
            </defs>
            <path d="M4 11.5 9.5 16 16 6l6.5 10L28 11.5 25.5 24h-19L4 11.5Z" fill={fill} />
            <rect x="6.5" y="25.5" width="19" height="3" rx="1.2" fill={fill} />
            <circle cx="16" cy="5" r="2" fill="#ffe08a" />
            <circle cx="3.6" cy="10.6" r="1.7" fill="#f5b81c" />
            <circle cx="28.4" cy="10.6" r="1.7" fill="#f5b81c" />
            <circle cx="16" cy="18" r="2" fill="#0d0907" opacity="0.55" />
        </svg>
    );
}

// "CrownMovie" wordmark with an "Admin" tag.
function Logo({ size = "md", className = "" }) {
    const text = size === "lg" ? "text-3xl" : "text-xl";
    const mark = size === "lg" ? "h-10 w-10" : "h-7 w-7";

    return (
        <span className={`inline-flex items-center gap-2 ${className}`}>
            <CrownMark className={mark} />
            <span className={`font-display font-extrabold tracking-tight ${text}`}>
                <span className="text-crown-cream">Crown</span>
                <span className="text-gold-gradient">Movie</span>
            </span>
            <span className="rounded-full border border-crown-gold/40 bg-crown-gold/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-crown-gold">
                Admin
            </span>
        </span>
    );
}

export default Logo;
