import { BRAND } from "../../brand";

// Crown mark, drawn inline so it needs no image file. Takes the text colour.
export function CrownMark({ className = "h-6 w-6" }) {
    return (
        <svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor" className={className}>
            <path d="M3 8l7.5 6.5L16 4l5.5 10.5L29 8l-3 18H6L3 8Z" />
        </svg>
    );
}

// Full wordmark: crown + site name.
function Logo({ className = "", size = "md" }) {
    const text = size === "lg" ? "text-5xl" : "text-[1.7rem]";
    const mark = size === "lg" ? "h-9 w-9" : "h-6 w-6";

    return (
        <span className={`inline-flex items-center gap-2 ${className}`}>
            <CrownMark className={`${mark} text-crown-coral`} />
            <span className={`font-display font-extrabold leading-none text-crown-cream ${text}`}>
                {BRAND.name}
            </span>
        </span>
    );
}

export default Logo;
