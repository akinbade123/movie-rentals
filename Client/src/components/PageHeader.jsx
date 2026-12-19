// Title block used at the top of list pages (Browse, Search, My List).
function PageHeader({ eyebrow, title, subtitle, children }) {
    return (
        <header className="mb-8 flex flex-col gap-4 sm:mb-10 md:flex-row md:items-end md:justify-between">
            <div>
                {eyebrow && (
                    <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-crown-gold">
                        {eyebrow}
                    </p>
                )}
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {title}
                </h1>
                {subtitle && <p className="mt-2 max-w-2xl text-sm text-gray-400 sm:text-base">{subtitle}</p>}
            </div>
            {children}
        </header>
    );
}

export default PageHeader;
