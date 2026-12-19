export function PublicPageHeader({
    eyebrow,
    title,
    description,
}: {
    eyebrow: string;
    title: string;
    description: string;
}) {
    return (
        <section className="scoreup-public-section relative isolate overflow-clip border-b border-slate-200 bg-white">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-32 right-[7vw] -z-10 size-[23rem] rounded-full border-[3.25rem] border-red-50"
            />
            <div className="scoreup-public-container">
                <p className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#B0000C]">
                    <span
                        aria-hidden="true"
                        className="h-0.5 w-6 rounded-full bg-[#E30613]"
                    />
                    {eyebrow}
                </p>
                <h1 className="scoreup-public-page-title">{title}</h1>
                <p className="mt-4 max-w-[62ch] text-base leading-relaxed font-medium text-slate-600 sm:text-lg">
                    {description}
                </p>
            </div>
        </section>
    );
}
