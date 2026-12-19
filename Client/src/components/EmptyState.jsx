import { Link } from "react-router-dom";

// Message for empty lists, errors and "nothing found".
function EmptyState({ title, message, actionLabel, actionTo }) {
    return (
        <div className="max-w-md py-4">
            <h2 className="text-xl font-bold text-crown-cream">{title}</h2>
            {message && <p className="mt-2 leading-7 text-crown-muted">{message}</p>}
            {actionLabel && actionTo && (
                <Link
                    to={actionTo}
                    className="mt-5 inline-block rounded-md bg-crown-coral px-5 py-3 font-bold text-crown-ink hover:bg-crown-coral-hi"
                >
                    {actionLabel}
                </Link>
            )}
        </div>
    );
}

export default EmptyState;
