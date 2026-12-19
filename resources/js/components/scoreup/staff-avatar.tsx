import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import type { User } from '@/types';

export function StaffAvatar({
    user,
    className,
}: {
    user?: Pick<User, 'name' | 'avatar'>;
    className?: string;
}) {
    const initials = useInitials();
    return (
        <Avatar className={className}>
            {user?.avatar && (
                <AvatarImage
                    src={user.avatar}
                    alt=""
                    className="object-cover"
                />
            )}
            <AvatarFallback className="scoreup-profile-avatar">
                {initials(user?.name ?? 'ScoreUp staff')}
            </AvatarFallback>
        </Avatar>
    );
}
