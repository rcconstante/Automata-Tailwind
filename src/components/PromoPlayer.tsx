import React, { useEffect, useRef, useState } from 'react';
import {
  Maximize02Icon,
  PauseIcon,
  PlayIcon,
  VolumeHighIcon,
  VolumeOffIcon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from './AppIcon';

interface PromoPlayerProps {
  src?: string;
  poster?: string;
  captionsSrc?: string;
}

function formatTime(secs: number): string {
  if (!Number.isFinite(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const PromoPlayer: React.FC<PromoPlayerProps> = ({
  src = '/videos/statecraft-promo.mp4',
  poster = '/videos/statecraft-promo-poster.jpg',
  captionsSrc = '/videos/statecraft-promo.en.vtt',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(60);
  const [userPaused, setUserPaused] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  // Smooth viewport-aware autoplay (plays automatically when visible, pauses when scrolled away)
  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container) return;

    const tryAutoplay = () => {
      if (userPaused) return;
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') {
        promise
          .then(() => {
            setAutoplayBlocked(false);
            setPlaying(true);
          })
          .catch(() => {
            setAutoplayBlocked(true);
            setPlaying(false);
          });
      }
    };

    tryAutoplay();

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (visible) {
          if (!userPaused && video.paused) tryAutoplay();
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [userPaused]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setUserPaused(false);
      setAutoplayBlocked(false);
      void video.play().catch(() => setAutoplayBlocked(true));
    } else {
      setUserPaused(true);
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted && video.paused) {
      setUserPaused(false);
      void video.play().catch(() => undefined);
    }
  };

  const handleUnmuteFromStart = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setMuted(false);
    // If near the very start, keep going; if mid-loop, let user hear right away or replay smoothly
    if (video.paused) {
      setUserPaused(false);
      void video.play().catch(() => undefined);
    }
  };

  const toggleCaptions = () => {
    const track = videoRef.current?.textTracks?.[0];
    if (!track) return;
    const next = track.mode === 'showing' ? 'hidden' : 'showing';
    track.mode = next;
    setCaptionsOn(next === 'showing');
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    video.currentTime = ratio * video.duration;
    setCurrentTime(video.currentTime);
    setProgress(ratio * 100);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!el || !video) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } catch {
      // ignore unsupported fullscreen errors
    }
  };

  return (
    <div
      ref={containerRef}
      className="group relative rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-slate-50 p-1.5 sm:p-2 shadow-[0_24px_70px_rgba(15,23,42,0.10)]"
    >
      <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-slate-950 border border-slate-200/60 aspect-video">
        <video
          ref={videoRef}
          className="w-full h-full object-cover block cursor-pointer"
          width={1920}
          height={1080}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-label="Statecraft product promotional film"
          onClick={togglePlay}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onLoadedMetadata={(e) => {
            if (e.currentTarget.duration) setDuration(e.currentTarget.duration);
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            setCurrentTime(v.currentTime);
            if (v.duration) setProgress((v.currentTime / v.duration) * 100);
          }}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
        >
          <source src={src} type="video/mp4" />
          <track kind="captions" src={captionsSrc} srcLang="en" label="English" />
        </video>

        {/* Centered play fallback only if browser blocked autoplay */}
        {autoplayBlocked && !playing && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Play Statecraft promo video"
            className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-slate-950/85 hover:bg-slate-900 text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-transform hover:scale-105"
          >
            <AppIcon icon={PlayIcon} size={26} className="ml-0.5" />
          </button>
        )}

        {/* Prominent 1-click "Watch with sound" pill while autoplaying muted */}
        {muted && playing && (
          <button
            type="button"
            onClick={handleUnmuteFromStart}
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-950/85 hover:bg-slate-900 text-white text-xs font-semibold backdrop-blur-md border border-white/15 shadow-lg transition-all hover:scale-[1.02]"
          >
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
            <AppIcon icon={VolumeHighIcon} size={14} />
            <span>Unmute film</span>
          </button>
        )}

        {/* Sleek bottom control overlay */}
        <div className="absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4 flex items-center gap-2 sm:gap-3 px-3 py-2 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/10 text-white shadow-xl opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause video' : 'Play video'}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-teal-600 flex items-center justify-center transition-colors shrink-0"
          >
            <AppIcon icon={playing ? PauseIcon : PlayIcon} size={14} className={playing ? '' : 'ml-0.5'} />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute video' : 'Mute video'}
            className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium transition-colors shrink-0"
          >
            <AppIcon icon={muted ? VolumeOffIcon : VolumeHighIcon} size={14} />
            <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound'}</span>
          </button>

          {/* Scrubbable progress bar */}
          <div
            role="slider"
            aria-label="Video progress"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            tabIndex={0}
            onClick={handleSeek}
            className="flex-1 h-6 flex items-center cursor-pointer group/bar"
          >
            <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-teal-400 rounded-full transition-[width] duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <span className="hidden sm:inline font-mono text-[11px] text-slate-300 tabular-nums shrink-0">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <button
            type="button"
            onClick={toggleCaptions}
            aria-label="Toggle English captions"
            aria-pressed={captionsOn}
            className={`px-2.5 h-8 rounded-full font-mono text-[11px] font-semibold transition-colors shrink-0 ${
              captionsOn
                ? 'bg-teal-500 text-slate-950'
                : 'bg-white/10 hover:bg-white/20 text-slate-200'
            }`}
          >
            CC
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label="Toggle fullscreen"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
          >
            <AppIcon icon={Maximize02Icon} size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PromoPlayer;
