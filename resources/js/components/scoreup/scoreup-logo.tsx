export function ScoreUpLogo({
    className = '',
    onLight = false,
}: {
    className?: string;
    onLight?: boolean;
}) {
    return (
        <img
            src="/brand/scoreup-logo-transparent.svg"
            alt="ScoreUp"
            width={3072}
            height={752}
            className={
                'block h-auto max-w-full ' +
                (onLight ? 'rounded-md bg-[#111827] ' : '') +
                className
            }
        />
    );
}
