import { useState } from 'react';
import { CreditCard, Gamepad2, Monitor, Trophy } from 'lucide-react';

interface CoverArtProps {
  title: string;
  platform: string;
  region: string;
  imageUrl: string | null;
  artTheme: string;
  artAccent: string;
  productType?: string;
  compact?: boolean;
}

export function CoverArt({
  title,
  platform,
  region,
  imageUrl,
  artTheme,
  artAccent,
  productType,
  compact = false,
}: CoverArtProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const Icon =
    productType === 'gift_card'
      ? CreditCard
      : platform === 'Xbox' || platform === 'PlayStation' || platform === 'Nintendo'
        ? Gamepad2
        : platform === 'Epic Games'
          ? Trophy
          : Monitor;

  if (imageUrl && !imgFailed) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#1a093f]">
        <img
          src={imageUrl}
          alt={`${title} cover artwork`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#140732]/90 via-[#140732]/35 to-transparent" />
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden p-4 select-none"
      style={{ background: artTheme }}
    >
      <div
        className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full opacity-20"
        style={{ backgroundColor: artAccent }}
      />
      <div
        className="pointer-events-none absolute -bottom-12 -left-8 h-32 w-32 rotate-12 border opacity-20"
        style={{ borderColor: artAccent }}
      />
      <div className="relative flex items-center justify-between gap-2 text-xs font-medium text-white/80">
        <span className="inline-flex items-center gap-1.5">
          <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: artAccent }} />
          <span className="truncate">{platform}</span>
        </span>
        {!compact && <span className="font-mono text-[10px] tracking-wide text-white/60">{region}</span>}
      </div>

      <div className="relative my-auto py-2">
        <div
          className="mb-2 h-0.5 w-8 rounded-full"
          style={{ backgroundColor: artAccent }}
        />
        <p
          className={`font-display font-bold leading-tight text-white ${
            compact ? 'text-sm line-clamp-2' : 'text-lg sm:text-xl line-clamp-3'
          }`}
        >
          {title}
        </p>
      </div>

      {!compact && (
        <div className="relative text-[11px] font-medium text-white/70">
          {productType === 'gift_card' ? 'Digital wallet code' : 'Official activation key'}
        </div>
      )}
    </div>
  );
}
