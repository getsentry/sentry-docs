'use client';

import styled from '@emotion/styled';
import {useEffect, useRef} from 'react';

type Video = {
  id: string;
  className?: string;
};

const ResponsiveEmbed = styled.div`
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  overflow: hidden;
  margin-bottom: 1rem;

  &:before {
    content: '';
    display: block;
    padding-top: 56.25%;
  }
`;

export function VimeoEmbed({id, className}: Video) {
  return (
    <ResponsiveEmbed className={className}>
      <StyledVimeoIframe
        src={`https://player.vimeo.com/video/${id}&dnt=true`}
        frameBorder="0"
        allowFullScreen
      />
    </ResponsiveEmbed>
  );
}

const StyledVimeoIframe = styled.iframe`
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: 0;
`;

type ProductTourProps = {
  /** Path to a muted MP4, for example `/product/logs/logs-tour.mp4`. */
  src: string;
  /** Describes what the tour shows, for screen readers. */
  title: string;
  /** Still frame shown before the video loads. */
  poster?: string;
};

/**
 * A silent, looping product walkthrough. It plays only while it is on screen, and
 * never on its own for readers who prefer reduced motion.
 */
export function ProductTour({src, title, poster}: ProductTourProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.5) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      {threshold: [0, 0.5]}
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <StyledVideo
      ref={ref}
      src={src}
      poster={poster}
      aria-label={title}
      muted
      loop
      playsInline
      controls
      preload="metadata"
    />
  );
}

const StyledVideo = styled.video`
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  margin-bottom: 1rem;
  border-radius: 0.5rem;
`;
