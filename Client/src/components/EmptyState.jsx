import { Link } from "react-router-dom";

import { CrownMark } from "./brand/Logo";

// Friendly message for empty lists, errors and "nothing found".
function EmptyState({ title, message, actionLabel, actionTo }) {
    return (
        <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl border border-crown-line bg-crown-surface/60 px-6 py-12 text-center">
            <CrownMark className="h-12 w-12 opacity-80" />
            <h2 className="mt-5 font-display text-xl font-bold text-white">{title}</h2>
            {message && <p className="mt-2 text-sm leading-6 text-gray-400">{message}</p>}
            {actionLabel && actionTo && (
                <Link
                    to={actionTo}
                    className="mt-6 rounded-full bg-crown-gold px-6 py-2.5 text-sm font-bold text-crown-ink transition hover:bg-crown-gold-hi"
                >
                    {actionLabel}
                </Link>
            )}
        </div>
    );
}

export default EmptyState;
