import { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number | null;
  onChange?: (score: number) => void;
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function StarRating({
  value,
  onChange,
  readonly = false,
  size = 'md',
}: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const displayValue = hoverValue ?? value ?? 0;

  const sizeClasses = {
    sm: 'w-3.5 h-3.5',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
  }[size];

  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => !readonly && setHoverValue(null)}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const isFull = displayValue >= starIndex;
        const isHalf = !isFull && displayValue >= starIndex - 0.5;

        return (
          <div key={starIndex} className="relative inline-flex">
            {/* Estrela base (vazia) */}
            <Star className={`${sizeClasses} text-zinc-700`} />

            {/* Preenchimento (inteiro ou metade esquerda) */}
            {(isFull || isHalf) && (
              <div
                className={`absolute inset-y-0 left-0 overflow-hidden ${
                  isHalf ? 'w-1/2' : 'w-full'
                }`}
              >
                <Star
                  className={`${sizeClasses} fill-amber-400 text-amber-400`}
                />
              </div>
            )}

            {/* Áreas clicáveis para 0.5 e 1.0 */}
            {!readonly && onChange && (
              <>
                <button
                  type="button"
                  aria-label={`${starIndex - 0.5} estrelas`}
                  onMouseEnter={() => setHoverValue(starIndex - 0.5)}
                  onClick={() => onChange(starIndex - 0.5)}
                  className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
                />
                <button
                  type="button"
                  aria-label={`${starIndex} estrelas`}
                  onMouseEnter={() => setHoverValue(starIndex)}
                  onClick={() => onChange(starIndex)}
                  className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}