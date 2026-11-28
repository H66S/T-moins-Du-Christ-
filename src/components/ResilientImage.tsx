import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#F3EFE7] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 text-stone-600 dark:text-stone-400 p-8 text-center ${className}`}
      >
        <BookOpen className="w-7 h-7 text-[#78350F] dark:text-amber-500 mb-3" strokeWidth={1.5} />
        <p className="font-serif text-xl italic text-stone-700 dark:text-stone-300">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
