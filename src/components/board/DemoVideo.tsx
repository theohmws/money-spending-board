import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type { useSpendingBoard } from '@/hooks/useSpendingBoard';

type Props = Pick<ReturnType<typeof useSpendingBoard>, 't' | 'lang'>;

// Silent, looping clip of the real app (made by scripts/landing-media).
// It starts by itself unless the visitor asked for less motion, and the
// button follows the video's own events, because browsers may refuse to
// autoplay (e.g. an iPhone in Low Power Mode).
export const DemoVideo = ({ t, lang }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    videoRef.current?.play()?.catch(() => setPlaying(false));
  };

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) play();
  }, [lang]);

  return (
    <figure className="mx-auto w-full max-w-64">
      <div className="relative overflow-hidden rounded-[2rem] border-4 border-foreground/80 bg-card shadow-lg">
        <video
          key={lang}
          ref={videoRef}
          src={`/landing/demo-${lang}.mp4`}
          poster={`/landing/demo-poster-${lang}.webp`}
          width={640}
          height={1280}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={t.landingDemoAlt}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="block h-auto w-full"
        />
        <button
          type="button"
          onClick={() => (playing ? videoRef.current?.pause() : play())}
          aria-label={playing ? t.landingDemoPause : t.landingDemoPlay}
          className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-full bg-foreground/70 text-background outline-none focus-visible:ring focus-visible:ring-ring"
        >
          {playing ? (
            <Pause className="size-4" aria-hidden="true" />
          ) : (
            <Play className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted-foreground">
        {t.landingDemoCaption}
      </figcaption>
    </figure>
  );
};
