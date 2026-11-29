'use client';

import { useEffect, useRef, useState } from 'react';
import { LuPause, LuPlay } from 'react-icons/lu';
import keywordGraphPoster from '@/assets/images/about/keyword-graph.webp';

// 2026.11.30 Hero 키워드 그래프 캡처(저화질) > 실제 그래프 동작 녹화 영상으로 교체
// - 동작 줄이기(prefers-reduced-motion) 설정 사용자는 자동 재생하지 않고 정지 화면(poster) 노출
// - 반복 재생 영상이므로 일시정지/재생 버튼 제공
const AboutHeroVideo = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduceMotion.matches) return;

    // 브라우저 자동 재생 정책으로 실패하면 정지 상태 유지
    video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className='about-hero__video'>
      <video
        ref={videoRef}
        src='/videos/about/keyword-graph.mp4'
        poster={keywordGraphPoster.src}
        width={822}
        height={944}
        muted
        loop
        playsInline
        preload='metadata'
        aria-label='메인 대시보드의 키워드 연관 그래프가 움직이는 화면. 1위 복고풍을 중심으로 상위 10개 키워드가 원과 선으로 연결되어 있다.'
      />
      <button
        type='button'
        className='about-hero__video-toggle'
        onClick={togglePlay}
        aria-label={isPlaying ? '영상 일시정지' : '영상 재생'}
      >
        {isPlaying ? (
          <LuPause aria-hidden='true' />
        ) : (
          <LuPlay aria-hidden='true' />
        )}
      </button>
    </div>
  );
};

export default AboutHeroVideo;
