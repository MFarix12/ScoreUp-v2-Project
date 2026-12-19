import type { ComponentProps } from 'react';

export default function AppLogoIcon({
    className,
    ...props
}: ComponentProps<'img'>) {
    return (
        <img
            {...props}
            src="/brand/scoreup-app-icon.svg"
            alt=""
            width={192}
            height={192}
            className={className}
        />
    );
}
