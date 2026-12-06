'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useRef } from 'react';
import type { TrendKeywordListItem } from '@/feature/trend/services/trend-keyword.service';
import ClothesCard from './ClothesCard';
import KeywordBubbleChart, {
  BUBBLE_METRIC_LABEL,
  BubbleMetric,
} from './KeywordBubbleChart';
import { KeywordPriceMix, KeywordStats, KeywordTags } from './KeywordFacts';
import { formatCount } from './format';

const METRICS: BubbleMetric[] = ['reviews', 'clothes'];

interface ExplorerProps {
  keywords: TrendKeywordListItem[]; // 순위 있는 키워드, 순위 오름차순
}

interface ViewProps extends ExplorerProps {
  selectedSlug: string | null;
  metric: BubbleMetric;
  onChange: (next: { k?: string; size?: BubbleMetric }) => void;
}

/**
 * 2026.12.07 트렌드 키워드 목록 화면 본문
 * - 좌측: 버블 차트 + 전체 순위 표 / 우측: 선택 키워드 사이드바
 * - 선택 키워드(?k=)와 버블 크기 기준(?size=)은 URL에 담아 공유·새로고침 시에도 유지
 */
const ExplorerView = ({
  keywords,
  selectedSlug,
  metric,
  onChange,
}: ViewProps) => {
  const sidebarRef = useRef<HTMLElement>(null);

  const selected =
    keywords.find(keyword => keyword.slug === selectedSlug) ?? keywords[0];

  const select = (slug: string, source: 'activate' | 'navigate') => {
    onChange({ k: slug });

    // 1열로 쌓이는 화면에서는 클릭 시 사이드바로 이동 (방향키 탐색 중에는 이동하지 않음)
    if (
      source === 'activate' &&
      window.matchMedia('(max-width: 1024px)').matches
    ) {
      const reduce = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      sidebarRef.current?.scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <div className="tk-explorer">
      <div className="tk-explorer__main">
        <div className="tk-panel tk-chart">
          <div className="tk-chart__toolbar">
            <h2 className="tk-chart__title">키워드 분포</h2>
            <fieldset className="tk-segment">
              <legend className="tk-segment__legend">원 크기 기준</legend>
              {METRICS.map(value => (
                <label key={value} className="tk-segment__option">
                  <input
                    type="radio"
                    name="tk-bubble-metric"
                    value={value}
                    checked={metric === value}
                    onChange={() => onChange({ size: value })}
                  />
                  <span>{BUBBLE_METRIC_LABEL[value]}</span>
                </label>
              ))}
            </fieldset>
          </div>

          <KeywordBubbleChart
            keywords={keywords}
            metric={metric}
            selectedSlug={selected?.slug ?? null}
            onSelect={select}
          />

          <p className="tk-note tk-chart__legend">
            <span className="tk-legend is-top10" aria-hidden />
            TOP 1~10
            <span className="tk-legend is-top20" aria-hidden />
            TOP 11~20
            <span className="tk-legend is-rest" aria-hidden />
            21위 이하
          </p>
        </div>

        <div className="tk-panel tk-ranking">
          <h2 className="tk-ranking__title">전체 순위</h2>
          <div className="tk-ranking__scroll">
            <table className="tk-table">
              <thead>
                <tr>
                  <th scope="col">순위</th>
                  <th scope="col">키워드</th>
                  <th scope="col" className="is-num">
                    리뷰 합계
                  </th>
                  <th scope="col" className="is-num">
                    수집 의류
                  </th>
                </tr>
              </thead>
              <tbody>
                {keywords.map(keyword => {
                  const isSelected = keyword.slug === selected?.slug;
                  return (
                    <tr
                      key={keyword.slug}
                      className={isSelected ? 'is-selected' : undefined}
                    >
                      <td className="is-num">{keyword.rank}</td>
                      <td>
                        <button
                          type="button"
                          className="tk-table__keyword"
                          aria-pressed={isSelected}
                          onClick={() => select(keyword.slug, 'activate')}
                        >
                          {keyword.name}
                        </button>
                      </td>
                      <td className="is-num">
                        {formatCount(keyword.totalReviews)}
                      </td>
                      <td className="is-num">
                        {formatCount(keyword.clothesCount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <aside
        ref={sidebarRef}
        className="tk-panel tk-sidebar"
        aria-labelledby="tk-sidebar-title"
      >
        {selected && (
          <>
            <p className="tk-visually-hidden" aria-live="polite">
              {selected.rank}위 {selected.name} 선택됨
            </p>

            <div className="tk-sidebar__head">
              <span className="tk-rank">
                {selected.rank}
                <small>위</small>
              </span>
              <div className="tk-sidebar__heading">
                <h2 id="tk-sidebar-title" className="tk-sidebar__title">
                  {selected.name}
                </h2>
                {selected.category && (
                  <p className="tk-sidebar__category">{selected.category}</p>
                )}
              </div>
            </div>

            {selected.description && (
              <p className="tk-sidebar__desc">{selected.description}</p>
            )}

            <KeywordStats keyword={selected} />
            <KeywordPriceMix keyword={selected} />
            <KeywordTags keyword={selected} />

            <section
              className="tk-preview"
              aria-labelledby="tk-preview-title"
            >
              <h3 id="tk-preview-title" className="tk-caption">
                인기 의류 {selected.previewClothes.length}개
              </h3>
              <ul className="tk-grid tk-grid--preview">
                {selected.previewClothes.map(item => (
                  <ClothesCard
                    key={item.productId}
                    item={item}
                    sizes="(max-width: 1024px) 45vw, 180px"
                  />
                ))}
              </ul>
              <Link
                href={`/trend/${encodeURIComponent(selected.slug)}`}
                className="tk-btn tk-btn--primary tk-preview__more"
              >
                의류 {formatCount(selected.clothesCount)}개 전체 보기
              </Link>
            </section>
          </>
        )}
      </aside>
    </div>
  );
};

const ExplorerWithParams = ({ keywords }: ExplorerProps) => {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const sizeParam = searchParams.get('size');
  const metric: BubbleMetric = sizeParam === 'clothes' ? 'clothes' : 'reviews';

  // 히스토리를 쌓지 않도록 replaceState 사용 (Next.js가 useSearchParams와 동기화)
  const onChange = (next: { k?: string; size?: BubbleMetric }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next.k) params.set('k', next.k);
    if (next.size) {
      if (next.size === 'reviews') params.delete('size');
      else params.set('size', next.size);
    }
    window.history.replaceState(null, '', `${pathname}?${params.toString()}`);
  };

  return (
    <ExplorerView
      keywords={keywords}
      selectedSlug={searchParams.get('k')}
      metric={metric}
      onChange={onChange}
    />
  );
};

// 정적(ISR) 페이지에서 useSearchParams를 쓰려면 Suspense 경계가 필요
// fallback은 기본 상태(1위 선택, 리뷰 합계 기준)로 같은 화면을 그려 HTML에도 내용이 담기도록 함
const TrendKeywordExplorer = ({ keywords }: ExplorerProps) => (
  <Suspense
    fallback={
      <ExplorerView
        keywords={keywords}
        selectedSlug={null}
        metric="reviews"
        onChange={() => {}}
      />
    }
  >
    <ExplorerWithParams keywords={keywords} />
  </Suspense>
);

export default TrendKeywordExplorer;
