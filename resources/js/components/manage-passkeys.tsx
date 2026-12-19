import { router } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';
import { DataTable, textColumn } from '@/components/scoreup/data-table';
import { destroy } from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyRegistrationController';
import { StaffPanel } from '@/components/scoreup/staff-panel';
import PasskeyItem from '@/components/passkey-item';
import PasskeyRegistration from '@/components/passkey-register';
import type { Passkey } from '@/types/auth';

export type Props = {
    canManagePasskeys?: boolean;
    passkeys?: Passkey[];
};

export default function ManagePasskeys(props: Props) {
    const passkeys = props.passkeys ?? [];

    const handleDelete = (id: number, onError: () => void) => {
        router.delete(destroy.url(id), {
            preserveScroll: true,
            onError,
        });
    };

    const handleRegisterSuccess = () => {
        router.reload();
    };

    if (!(props.canManagePasskeys ?? false)) {
        return null;
    }

    return (
        <StaffPanel
            title="Passkeys"
            description="Manage your passkeys for passwordless sign-in"
        >
            <div className="space-y-4">
                <DataTable<Passkey>
                    name="Registered passkeys"
                    rows={passkeys}
                    rowId={(row) => row.id}
                    empty="No passkeys yet. Add a passkey to sign in without a password."
                    columns={[
                        textColumn('Passkey', (row) => row.name, {
                            heading: true,
                            cell: (row) => (
                                <span className="flex items-center gap-2">
                                    <KeyRound size={16} aria-hidden="true" />
                                    {row.name}
                                </span>
                            ),
                        }),
                        textColumn('Authenticator', (row) => row.authenticator),
                        {
                            id: 'added',
                            label: 'Added',
                            cell: (row) => row.created_at_diff,
                        },
                        {
                            id: 'last-used',
                            label: 'Last used',
                            cell: (row) => row.last_used_at_diff ?? '–',
                        },
                        {
                            id: 'actions',
                            label: 'Actions',
                            align: 'end',
                            cell: (row) => (
                                <PasskeyItem
                                    passkey={row}
                                    onDelete={handleDelete}
                                />
                            ),
                        },
                    ]}
                />

                <PasskeyRegistration onSuccess={handleRegisterSuccess} />
            </div>
        </StaffPanel>
    );
}
