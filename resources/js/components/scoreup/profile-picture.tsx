import { router } from '@inertiajs/react';
import { Camera, ImagePlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { destroy, store } from '@/routes/profile/photo';
import type { User } from '@/types';
import { StaffAvatar } from './staff-avatar';

const maxBytes = 5 * 1024 * 1024;
const cropSize = 384;
const centeredCrop = { zoom: 1, x: 0, y: 0 };

async function supportedImage(file: File) {
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const startsWith = (signature: number[]) =>
        signature.every((byte, index) => bytes[index] === byte);

    return (
        startsWith([0xff, 0xd8, 0xff]) ||
        startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ||
        (startsWith([0x52, 0x49, 0x46, 0x46]) &&
            String.fromCharCode(...bytes.subarray(8)) === 'WEBP')
    );
}

export function ProfilePicture({ user }: { user: User }) {
    const [open, setOpen] = useState(false);
    const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
    const [crop, setCrop] = useState(centeredCrop);
    const [error, setError] = useState<string>();
    const [choosing, setChoosing] = useState(false);
    const [saving, setSaving] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const selection = useRef(0);

    useEffect(() => {
        return () => {
            selection.current++;
        };
    }, []);
    useEffect(() => () => bitmap?.close(), [bitmap]);
    useEffect(() => {
        if (!bitmap) return;

        const context = canvas.current?.getContext('2d');
        const edge = Math.min(bitmap.width, bitmap.height) / crop.zoom;
        const x = ((bitmap.width - edge) * (100 + crop.x)) / 200;
        const y = ((bitmap.height - edge) * (100 + crop.y)) / 200;
        context?.clearRect(0, 0, cropSize, cropSize);
        context?.drawImage(bitmap, x, y, edge, edge, 0, 0, cropSize, cropSize);
    }, [bitmap, crop]);

    function changeOpen(next: boolean) {
        if (!next) {
            selection.current++;
            setBitmap(null);
            setError(undefined);
            setChoosing(false);
        }
        setOpen(next);
    }

    async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        const current = ++selection.current;
        setChoosing(true);
        setError(undefined);
        setBitmap(null);
        try {
            if (file.size > maxBytes) {
                setError('Choose an image that is 5 MB or smaller.');
                return;
            }
            const supported = await supportedImage(file);
            if (selection.current !== current) return;
            if (!supported) {
                setError('Choose a JPG, PNG or WebP image.');
                return;
            }
            const image = await createImageBitmap(file);
            if (selection.current !== current) {
                image.close();
                return;
            }
            if (image.width * image.height > 36_000_000) {
                image.close();
                setError('Choose an image under 36 megapixels.');
                return;
            }
            setCrop(centeredCrop);
            setBitmap(image);
        } catch {
            if (selection.current === current) {
                setError('This image could not be opened.');
            }
        } finally {
            if (selection.current === current) setChoosing(false);
        }
    }

    const visitOptions = {
        preserveScroll: true,
        onSuccess: () => changeOpen(false),
        onError: (errors: Record<string, string>) =>
            setError(errors.photo ?? Object.values(errors)[0]),
        onFinish: () => setSaving(false),
    };

    function savePhoto() {
        if (!bitmap || !canvas.current) return;

        setError(undefined);
        setSaving(true);
        canvas.current.toBlob((blob) => {
            if (!blob) {
                setError('This crop could not be saved.');
                setSaving(false);
                return;
            }
            const photo = new File([blob], 'profile.png', { type: 'image/png' });
            router.post(store.url(), { photo }, visitOptions);
        }, 'image/png');
    }

    return (
        <div className="scoreup-profile-hero">
            <Dialog
                open={open}
                onOpenChange={(next) => !saving && changeOpen(next)}
            >
                <div className="relative">
                    <StaffAvatar
                        user={user}
                        className="scoreup-profile-hero-avatar"
                    />
                    <DialogTrigger asChild>
                        <Button
                            type="button"
                            size="icon"
                            className="scoreup-profile-camera"
                            aria-label="Change profile picture"
                        >
                            <Camera aria-hidden="true" />
                        </Button>
                    </DialogTrigger>
                </div>
                <DialogContent className="scoreup-photo-dialog">
                    <DialogTitle>Profile picture</DialogTitle>
                    <DialogDescription>
                        Choose a photo, then zoom or reposition it to adjust the crop.
                    </DialogDescription>

                    <div className="scoreup-photo-preview">
                        {bitmap ? (
                            <canvas
                                ref={canvas}
                                width={cropSize}
                                height={cropSize}
                                aria-label="Cropped profile picture preview"
                                role="img"
                            />
                        ) : (
                            <StaffAvatar
                                user={user}
                                className="scoreup-profile-hero-avatar"
                            />
                        )}
                    </div>
                    <input
                        ref={input}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                        aria-label="Profile picture file"
                        onChange={choosePhoto}
                        hidden
                    />
                    <Button
                        type="button"
                        variant="outline"
                        disabled={saving || choosing}
                        onClick={() => input.current?.click()}
                    >
                        <ImagePlus aria-hidden="true" />
                        {choosing ? 'Opening photo…' : 'Choose photo'}
                    </Button>
                    <p className="scoreup-type-description text-muted-foreground">
                        JPG, JPEG, PNG or WebP. Maximum 5 MB.
                    </p>

                    {bitmap && (
                        <div className="scoreup-photo-controls">
                            <label>
                                Zoom
                                <input
                                    type="range"
                                    min="1"
                                    max="3"
                                    step="0.05"
                                    value={crop.zoom}
                                    disabled={saving}
                                    onChange={(event) =>
                                        setCrop({ ...crop, zoom: event.target.valueAsNumber })
                                    }
                                />
                            </label>
                            <label>
                                Horizontal position
                                <input
                                    type="range"
                                    min="-100"
                                    max="100"
                                    value={crop.x}
                                    disabled={saving || (crop.zoom === 1 && bitmap.width <= bitmap.height)}
                                    onChange={(event) =>
                                        setCrop({ ...crop, x: event.target.valueAsNumber })
                                    }
                                />
                            </label>
                            <label>
                                Vertical position
                                <input
                                    type="range"
                                    min="-100"
                                    max="100"
                                    value={crop.y}
                                    disabled={saving || (crop.zoom === 1 && bitmap.height <= bitmap.width)}
                                    onChange={(event) =>
                                        setCrop({ ...crop, y: event.target.valueAsNumber })
                                    }
                                />
                            </label>
                        </div>
                    )}
                    {error && (
                        <div role="alert">
                            <InputError message={error} />
                        </div>
                    )}
                    <DialogFooter>
                        {user.avatar && (
                            <Button
                                type="button"
                                variant="ghost"
                                className="mr-auto text-destructive"
                                disabled={saving}
                                onClick={() => {
                                    setError(undefined);
                                    setSaving(true);
                                    router.delete(destroy.url(), visitOptions);
                                }}
                            >
                                Remove photo
                            </Button>
                        )}
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={saving}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            type="button"
                            disabled={!bitmap || saving || choosing}
                            onClick={savePhoto}
                        >
                            Save photo
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
