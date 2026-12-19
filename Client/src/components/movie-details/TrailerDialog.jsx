import { useEffect, useRef } from "react";
import { X } from "lucide-react";

// Plays the trailer with sound, on top of the page.
function TrailerDialog({ title, src, onClose }) {
    const dialogRef = useRef(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        dialog.showModal();
        return () => dialog.close();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-label={`${title} trailer`}
            // Escape closes the dialog; keep the page's state in step.
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            className="m-auto w-full max-w-5xl bg-transparent p-4 text-white backdrop:bg-crown-night/90"
        >
            <div className="mb-3 flex items-center justify-between gap-4">
                <h2 className="truncate font-display text-3xl font-bold leading-none">
                    {title}
                </h2>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close trailer"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-crown-raised hover:bg-crown-line"
                >
                    <X size={22} />
                </button>
            </div>

            <video
                src={src}
                controls
                autoPlay
                playsInline
                className="aspect-video max-h-[75vh] w-full rounded bg-black"
            />
        </dialog>
    );
}

export default TrailerDialog;
