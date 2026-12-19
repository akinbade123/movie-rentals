// Title block used at the top of list pages (Browse, Search, My List).
function PageHeader({ title, subtitle }) {
    return (
        <header className="mb-8">
            <h1 className="break-words font-display text-5xl font-extrabold leading-[0.95] text-crown-cream sm:text-6xl">
                {title}
            </h1>
            {subtitle && <p className="mt-2 max-w-2xl text-base text-crown-muted">{subtitle}</p>}
        </header>
    );
}

export default PageHeader;
