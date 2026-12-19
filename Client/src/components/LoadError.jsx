// Shown when the movies couldn't be loaded at all.
function LoadError({ message, onRetry, className = "" }) {
    return (
        <div role="alert" className={className}>
            <h2 className="font-display text-4xl font-bold leading-none">
                Movies didn't load
            </h2>
            <p className="mt-3 max-w-md leading-7 text-crown-muted">{message}</p>
            <button
                type="button"
                onClick={onRetry}
                className="mt-5 rounded-md bg-crown-coral px-5 py-3 font-bold text-crown-ink hover:bg-crown-coral-hi"
            >
                Try again
            </button>
        </div>
    );
}

export default LoadError;
