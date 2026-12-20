import { useEffect, useState } from "react";

// Grey shapes in the layout of the page that is loading, so nothing jumps
// when the real content arrives.

const block = "rounded bg-crown-surface motion-safe:animate-pulse";

const times = (count) => Array.from({ length: count }, (_, index) => index);

// The free server sleeps when unused, so explain an unusually long wait.
export function SlowNotice({ after = 5000, className = "" }) {
    const [isSlow, setIsSlow] = useState(false);

    useEffect(() => {
        const timer = window.setTimeout(() => setIsSlow(true), after);
        return () => window.clearTimeout(timer);
    }, [after]);

    return (
        <p role="status" className={`min-h-6 text-crown-muted ${className}`}>
            {isSlow && "Still loading. The first visit can take up to a minute."}
        </p>
    );
}

export function RowSkeleton() {
    return (
        <div data-loading aria-hidden="true" className="overflow-hidden px-4 py-3 sm:px-6 sm:py-4 lg:px-12 lg:py-5">
            <div className={`h-9 w-48 ${block}`} />
            <div className="flex gap-3 py-5 sm:gap-4">
                {times(9).map((index) => (
                    <div
                        key={index}
                        className={`h-[210px] w-[140px] flex-none sm:h-[240px] sm:w-[160px] lg:h-[300px] lg:w-[200px] ${block}`}
                    />
                ))}
            </div>
        </div>
    );
}

export function GridSkeleton() {
    return (
        <div
            data-loading
            aria-hidden="true"
            className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
        >
            {times(12).map((index) => (
                <div key={index}>
                    <div className={`aspect-[2/3] ${block}`} />
                    <div className={`mt-3 h-5 w-3/4 ${block}`} />
                    <div className={`mt-2 h-4 w-1/2 ${block}`} />
                </div>
            ))}
        </div>
    );
}

export function GenresSkeleton() {
    return (
        <div data-loading aria-hidden="true" className="grid gap-3 md:grid-cols-2 lg:gap-4">
            {times(10).map((index) => (
                <div key={index} className={`h-32 sm:h-36 ${block}`} />
            ))}
        </div>
    );
}

export function DetailsSkeleton() {
    return (
        <main className="mt-12 flex min-h-[calc(100svh-3rem)] flex-col justify-end px-4 pb-8 sm:mt-14 sm:px-6 md:min-h-[clamp(560px,48vw,800px)] md:justify-center lg:mt-16 lg:px-12">
            <div data-loading aria-hidden="true" className="max-w-xl">
                <div className={`h-16 w-4/5 lg:h-20 ${block}`} />
                <div className={`mt-6 h-5 ${block}`} />
                <div className={`mt-3 h-5 w-5/6 ${block}`} />
                <div className={`mt-3 h-5 w-1/2 ${block}`} />
                <div className={`mt-8 h-14 sm:w-72 ${block}`} />
                <div className="mt-6 flex gap-5">
                    {times(5).map((index) => (
                        <div key={index} className="h-12 w-12 rounded-full bg-crown-surface motion-safe:animate-pulse" />
                    ))}
                </div>
            </div>
            <SlowNotice className="mt-6" />
        </main>
    );
}
