// Lifts the opening screen (see index.html) once the page behind it is
// complete: fonts, movies and every picture in view.

// Never keep anyone waiting longer than this; the page's own placeholders
// take over from here.
const MAX_WAIT = 4000;
// Fonts matter less than content, so give up on them sooner.
const FONT_WAIT = 1500;
const CHECK_EVERY = 80;

const isInView = (image) => {
    const box = image.getBoundingClientRect();
    return (
        box.width > 0 &&
        box.bottom > 0 &&
        box.top < window.innerHeight &&
        box.right > 0 &&
        box.left < window.innerWidth
    );
};

const isPageReady = (waited) =>
    document.getElementById("root").childElementCount > 0 &&
    !document.querySelector("[data-loading]") &&
    (document.fonts.status === "loaded" || waited > FONT_WAIT) &&
    [...document.images].filter(isInView).every((image) => image.complete);

export function liftSplashWhenReady() {
    const splash = document.getElementById("splash");
    if (!splash) return;

    const startedAt = performance.now();

    const timer = window.setInterval(() => {
        const waited = performance.now() - startedAt;
        if (!isPageReady(waited) && waited < MAX_WAIT) return;

        window.clearInterval(timer);
        splash.classList.add("is-done");
        window.setTimeout(() => splash.remove(), 400);
    }, CHECK_EVERY);
}
