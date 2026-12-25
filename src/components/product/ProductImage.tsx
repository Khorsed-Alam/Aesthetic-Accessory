import { useState } from 'react';
import { Gem } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ProductImageProps {
  src?: string | null;
  alt: string;
  aspect?: 'square' | '4/3' | '3/4';
  zoomOnHover?: boolean;
  className?: string;
}

const aspectClasses = {
  square: 'aspect-square',
  '4/3': 'aspect-[4/3]',
  '3/4': 'aspect-[3/4]',
};

export function ProductImage({
  src,
  alt,
  aspect = 'square',
  zoomOnHover = true,
  className,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden bg-surface-container-low',
        aspectClasses[aspect],
        className
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn(
            'h-full w-full object-cover',
            zoomOnHover && 'transition-transform duration-surface-enter group-hover:scale-105'
          )}
        />
      ) : (
        <div
          aria-label={alt}
          className="flex h-full w-full items-center justify-center text-outline-variant"
        >
          <Gem className="h-10 w-10" strokeWidth={1.25} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
