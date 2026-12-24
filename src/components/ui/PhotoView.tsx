import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getPhoto } from '../../lib/photoDb';

interface PhotoViewProps {
  photoId?: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
}

export const PhotoView: React.FC<PhotoViewProps> = ({
  photoId,
  fallbackSrc,
  alt,
  className = 'h-full w-full object-cover',
}) => {
  const [src, setSrc] = useState<string | null>(fallbackSrc ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    if (!photoId) {
      setSrc(fallbackSrc ?? null);
      return;
    }
    void getPhoto(photoId).then((data) => {
      if (active) {
        setSrc(data ?? fallbackSrc ?? null);
      }
    });
    return () => {
      active = false;
    };
  }, [photoId, fallbackSrc]);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#18181C] text-[#6E737D]">
        <ImageOff className="h-6 w-6 stroke-[1.5]" />
        <span className="mt-1.5 text-xs">No photo</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
