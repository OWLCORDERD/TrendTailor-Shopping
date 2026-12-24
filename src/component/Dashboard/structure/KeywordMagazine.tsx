'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Image from 'next/image';
import Link from 'next/link';
import React, {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { KeywordMagazine as CSS } from '@/styles';
import type { GraphRankTier } from '@/feature/trend/jobs/build-graph.jobs';
import type { loadCutout } from '@/shared/lib/garment-cutout';
import { DashboardContext } from '../../../../context/DashboardContext';

type Cutout = NonNullable<Awaited<ReturnType<typeof loadCutout>>>;

const TIER_LABEL: Record<GraphRankTier, string> = {
  'top1-10': '1위~10위',
  'top11-20': '11위~20위',
};
const RELATED_LIMIT = 3;
const EXTRA_ITEMS = 3;
const PAGE_TONES = ['red', 'sky', 'cobalt', 'sand', 'blush'];
const HOLD = 0.2; // 한 장 분량의 스크롤 중 앞뒤로 멈춰 있는 비율

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** 스크롤 진행률 → 책 위치 (정수면 펼친 상태, 소수면 넘어가는 중) */
const toPosition = (progress: number, count: number, reduced: boolean) => {
  const raw = progress * (count - 1);
  if (reduced) return Math.round(raw);
  const page = Math.floor(raw);
  const turn = clamp((raw - page - HOLD) / (1 - HOLD * 2));
  return page + turn * turn * (3 - 2 * turn);
};

/**
 * 펼침면 하나의 넘김 상태.
 * 앞쪽 절반은 이전 면의 오른쪽 장이 들리고, 뒤쪽 절반은 다음 면의 왼쪽 장이 내려앉는다
 */
const spreadVars = (index: number, position: number, count: number) => {
  const t = position - index;
  const land = clamp((t + 0.5) * 2);
  const lift = clamp(t * 2);
  const visible = (shown: boolean) => (shown ? 'visible' : 'hidden');
  return {
    '--land': land.toFixed(4),
    '--lift': lift.toFixed(4),
    '--turn': clamp(t).toFixed(4),
    '--rise': clamp(land * 2 - 1).toFixed(4),
    '--left-visible': visible(land > 0 && t < 1),
    '--right-visible': visible(lift < 1 && t > -1),
    '--page-visible': visible(t > -1 && t < 1),
    '--left-order': String(index + 1),
    '--right-order': String(count - index),
  };
};

/**
 * 2026.12.24 키워드 매거진 (기존 d3 force 연관 그래프 대체)
 * - 화면을 고정(sticky)하고 스크롤에 맞춰 책장을 넘긴다. 키워드 하나가 펼침면 하나
 * - 넘김 각도는 매 프레임 CSS 변수로만 전달해 스크롤 중 React 렌더링을 줄인다
 */
const KeywordMagazine = () => {
  const { graphTiers, magazineItems } = useContext(DashboardContext);

  const [tier, setTier] = useState<GraphRankTier>('top1-10');
  const [current, setCurrent] = useState(0);
  const [cutouts, setCutouts] = useState<Record<string, Cutout>>({});

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  const graph = graphTiers[tier];
  const nodes = useMemo(() => graph?.nodes ?? [], [graph]);

  // 키워드별 연관 키워드 (브랜드 유사도 높은 순)
  const relatedByIndex = useMemo(() => {
    const indexOf = new Map(nodes.map((node, index) => [node.id, index]));
    return nodes.map(node =>
      (graph?.links ?? [])
        .filter(link => link.source === node.id || link.target === node.id)
        .map(link => ({
          index: indexOf.get(
            link.source === node.id ? link.target : link.source
          )!,
          similarity: Math.round(link.value * 10),
        }))
        .sort((a, b) => b.similarity - a.similarity || a.index - b.index)
        .slice(0, RELATED_LIMIT)
    );
  }, [graph, nodes]);

  // 스크롤 → 책장 넘김
  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const book = bookRef.current;
    if (!track || !stage || !book || nodes.length < 2) return;

    gsap.registerPlugin(ScrollTrigger);
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const spreads = [...book.querySelectorAll<HTMLElement>('.spread')];

    const render = (progress: number) => {
      const position = toPosition(progress, nodes.length, reduced);
      book.style.setProperty('--read', progress.toFixed(4));
      spreads.forEach((spread, index) => {
        Object.entries(spreadVars(index, position, nodes.length)).forEach(
          ([name, value]) => spread.style.setProperty(name, value)
        );
      });
      setCurrent(Math.round(position));
    };

    const trigger = ScrollTrigger.create({
      trigger: track,
      start: () => `top ${parseFloat(getComputedStyle(stage).top)}px`,
      end: () => `+=${track.offsetHeight - stage.offsetHeight}`,
      onUpdate: self => render(self.progress),
      onRefresh: self => render(self.progress),
      // 넘기다 만 상태로 멈추지 않게 가까운 면에 맞춘다
      snap: reduced
        ? undefined
        : {
            snapTo: 1 / (nodes.length - 1),
            duration: { min: 0.2, max: 0.6 },
            delay: 0.12,
            ease: 'power1.inOut',
            inertia: false,
          },
    });
    triggerRef.current = trigger;
    render(trigger.progress);
    // 웹폰트·이미지로 위쪽 높이가 달라지면 시작 위치를 다시 잰다 (true: 스크롤이 끝난 뒤)
    const observer = new ResizeObserver(() => ScrollTrigger.refresh(true));
    observer.observe(track.closest('main') ?? track);

    return () => {
      observer.disconnect();
      trigger.kill();
      triggerRef.current = null;
    };
  }, [nodes]);

  // 화면에 가까워지면 이 구간의 대표 상품을 오려낸다
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let cancelled = false;
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const { loadCutout } = await import('@/shared/lib/garment-cutout');
        nodes.forEach(async ({ name }) => {
          const cutout = await loadCutout(
            (magazineItems[name] ?? []).map(item => item.thumbnail)
          );
          if (cutout && !cancelled) {
            setCutouts(prev => ({ ...prev, [name]: cutout }));
          }
        });
      },
      { rootMargin: '800px 0px' }
    );
    observer.observe(track);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [nodes, magazineItems]);

  const goTo = (index: number) => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const ratio = index / (nodes.length - 1);
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    window.scrollTo({
      top: trigger.start + (trigger.end - trigger.start) * ratio,
      behavior: reduced ? 'instant' : 'smooth',
    });
  };

  if (nodes.length === 0) return null;

  return (
    <CSS.Container aria-labelledby="keyword-magazine-title">
      <div className="intro">
        <h2 id="keyword-magazine-title">넘겨 보는 이달의 취향</h2>
        <p>
          키워드마다 한 면씩 엮었습니다. 스크롤을 내리면 다음 순위로 넘어갑니다.
        </p>
        <div className="controls">
          <div className="tiers" role="group" aria-label="순위 구간">
            {(graph?.meta.availableTiers ?? []).map(item => (
              <button
                key={item}
                type="button"
                aria-pressed={item === tier}
                onClick={() => setTier(item)}
              >
                {TIER_LABEL[item]}
              </button>
            ))}
          </div>
          <Link href="/trend">전체 키워드 보기</Link>
        </div>
      </div>

      <div
        ref={trackRef}
        className="track"
        style={{ '--turns': nodes.length - 1 } as React.CSSProperties}
      >
        <div ref={stageRef} className="stage">
          <div ref={bookRef} className="book">
            {nodes.map((node, index) => {
              const items = magazineItems[node.name] ?? [];
              const cutout = cutouts[node.name];
              const lead = cutout ? items[cutout.index] : undefined;
              const related = relatedByIndex[index];
              const near = Math.abs(index - current) <= 1;

              return (
                <article
                  key={node.id}
                  className="spread"
                  aria-labelledby={`keyword-${node.rank}`}
                  style={
                    spreadVars(index, 0, nodes.length) as React.CSSProperties
                  }
                >
                  <div
                    className="photo"
                    data-tone={PAGE_TONES[index % PAGE_TONES.length]}
                  >
                    <span
                      className="rank"
                      data-wide={node.rank > 9}
                      aria-hidden
                    >
                      {node.rank}
                    </span>
                    {cutout && (
                      // 브라우저에서 오려낸 data URL이라 next/image 최적화 대상이 아님
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        className="lead"
                        data-clean={cutout.clean}
                        src={cutout.src}
                        alt=""
                      />
                    )}
                    {lead && (
                      <a
                        className="credit"
                        href={lead.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>{lead.title}</span>
                        {lead.price > 0 &&
                          `${lead.price.toLocaleString('ko-KR')}원`}
                      </a>
                    )}
                  </div>

                  <div className="text">
                    <h3 id={`keyword-${node.rank}`}>
                      <span className="sr-only">{node.rank}위 </span>
                      {node.name}
                    </h3>
                    <p className="story">
                      수집한 의류 {node.clothesCount.toLocaleString('ko-KR')}
                      벌에 리뷰 {node.totalReviews.toLocaleString('ko-KR')}개가
                      모였습니다. 참여한 브랜드는{' '}
                      {node.brandTotalCount.toLocaleString('ko-KR')}곳입니다.
                    </p>

                    {related.length > 0 && (
                      <div className="related">
                        <h4>브랜드가 겹치는 키워드</h4>
                        <ul>
                          {related.map(({ index: to, similarity }) => (
                            <li key={nodes[to].id}>
                              <button type="button" onClick={() => goTo(to)}>
                                <b>{nodes[to].name}</b>
                                <i
                                  aria-hidden
                                  style={{
                                    width: `${(similarity / Math.max(related[0].similarity, 1)) * 100}%`,
                                  }}
                                />
                                <span>{similarity}%</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <ul className="extras" aria-label="함께 수집한 옷">
                      {near &&
                        items
                          .filter(item => item !== lead)
                          .slice(0, EXTRA_ITEMS)
                          .map(item => (
                            <li key={item.thumbnail}>
                              <a
                                href={item.link}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Image
                                  src={item.thumbnail}
                                  alt={item.title}
                                  width={180}
                                  height={180}
                                />
                              </a>
                            </li>
                          ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>

          <nav aria-label="순위별로 이동">
            {nodes.map((node, index) => (
              <button
                key={node.id}
                type="button"
                aria-current={index === current}
                aria-label={`${node.rank}위 ${node.name}`}
                onClick={() => goTo(index)}
              >
                <b>{node.rank}</b>
                <span>{node.name}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
    </CSS.Container>
  );
};

export default KeywordMagazine;
