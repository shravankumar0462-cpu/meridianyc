import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface EditorialFigureProps {
  src: string;
  alt: string;
  caption?: string;
  aspectClass?: string;
  roundedClass?: string;
  className?: string;
  imgClassName?: string;
  objectPosition?: string;
  priority?: boolean;
}

/**
 * Resilient editorial photograph frame adhering to Meridian's warm ivory &
 * grey-green visual grammar. Falls back gracefully if an image fails to load.
 */
export function EditorialFigure({
  src,
  alt,
  caption,
  aspectClass = 'aspect-[16/10]',
  roundedClass = 'rounded-2xl',
  className = '',
  imgClassName = '',
  objectPosition = 'object-center',
  priority = false,
}: EditorialFigureProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`m-0 ${className}`}>
      <div
        className={`relative w-full overflow-hidden border border-[#DCE2DC] bg-[#EAECE5] ${aspectClass} ${roundedClass}`}
      >
        {failed ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#EAECE5] p-6 text-center">
            <ImageOff className="w-5 h-5 text-[#24786A]" aria-hidden="true" />
            <span className="text-xs text-[#68736F] max-w-[24ch] leading-snug">
              {alt}
            </span>
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover ${objectPosition} transition-transform duration-500 ease-out ${imgClassName}`}
          />
        )}
      </div>
      {caption && (
        <figcaption className="mt-2 text-xs text-[#68736F] leading-relaxed">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
