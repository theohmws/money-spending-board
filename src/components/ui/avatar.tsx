import { useState } from 'react';

import { cn } from '@/utils/cn';

type Props = {
  color: string;
  initial?: string;
  photoUrl?: string;
  className?: string;
};

// The initial stays underneath, so it shows while the photo loads and when it
// can't (offline, or the account's photo was removed).
export const Avatar = ({ color, initial, photoUrl, className }: Props) => {
  const [failedUrl, setFailedUrl] = useState<string>();

  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white',
        className
      )}
      style={{ background: color }}
    >
      {initial}
      {photoUrl && photoUrl !== failedUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(photoUrl)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
};
