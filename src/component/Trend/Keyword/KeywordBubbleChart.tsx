'use client';

import { hierarchy, pack } from 'd3';
import { KeyboardEvent, useMemo, useRef } from 'react';
import type { TrendKeywordListItem } from '@/feature/trend/services/trend-keyword.service';
import { formatCount } from './format';

export type BubbleMetric = 'reviews' | 'clothes';

export const BUBBLE_METRIC_LABEL: Record<BubbleMetric, string> = {
  reviews: '리뷰 합계',
  clothes: '수집 의류 수',
};

const VIEW_SIZE = 640;

type PackDatum = {
  keyword?: TrendKeywordListItem;
  value?: number;
  children?: PackDatum[];
};

export const getMetricValue = (
  keyword: TrendKeywordListItem,
  metric: BubbleMetric
) => (metric === 'reviews' ? keyword.totalReviews : keyword.clothesCount);

const getTierClass = (rank: number | null) => {
  if (rank !== null && rank <= 10) return 'is-top10';
  if (rank !== null && rank <= 20) return 'is-top20';
  return 'is-rest';
};

// 원 안에 들어갈 만큼만 키워드명을 자름 (한글 1자 ≈ 1em 가정)
const fitLabel = (name: string, radius: number, fontSize: number) => {
  const maxChars = Math.floor((radius * 1.6) / fontSize);
  if (name.length <= maxChars) return name;
  return maxChars > 1 ? `${name.slice(0, maxChars - 1)}…` : '';
};

interface Props {
  keywords: TrendKeywordListItem[]; // 순위가 있는 키워드만, 순위 오름차순
  metric: BubbleMetric;
  selectedSlug: string | null;
  onSelect: (slug: string, source: 'activate' | 'navigate') => void;
}

/**
 * 2026.12.07 트렌드 키워드 원형 노드(버블) 차트
 * - 연관 링크가 없으므로 force 시뮬레이션 대신 d3.pack 고정 배치 사용 (매번 같은 위치, 흔들림·연산 비용 없음)
 * - 레이아웃 계산만 d3에 맡기고 렌더링은 React SVG로 처리 → SSR 결과에도 버블이 그대로 보임
 * - 원 면적이 선택한 지표(리뷰 합계 / 수집 의류 수)에 비례
 * - 키보드: 차트 전체가 Tab 정지점 1개, 방향키·Home·End로 순위 순서 이동 (roving tabindex)
 */
const KeywordBubbleChart = ({
  keywords,
  metric,
  selectedSlug,
  onSelect,
}: Props) => {
  const nodeRefs = useRef(new Map<string, SVGGElement>());

  const leaves = useMemo(() => {
    if (keywords.length === 0) return [];

    // 값이 0인 키워드도 클릭할 수 있도록 최대값의 2%를 최소 크기로 보정
    const maxValue = Math.max(...keywords.map(k => getMetricValue(k, metric)));
    const floor = maxValue > 0 ? maxValue * 0.02 : 1;

    const root = hierarchy<PackDatum>({
      children: keywords.map(keyword => ({
        keyword,
        value: Math.max(getMetricValue(keyword, metric), floor),
      })),
    }).sum(d => d.value ?? 0);

    return pack<PackDatum>().size([VIEW_SIZE, VIEW_SIZE]).padding(6)(root)
      .leaves()
      .filter(leaf => leaf.data.keyword);
  }, [keywords, metric]);

  const order = keywords.map(k => k.slug);
  const focusSlug =
    selectedSlug && order.includes(selectedSlug) ? selectedSlug : order[0];

  const moveFocus = (fromSlug: string, event: KeyboardEvent<SVGGElement>) => {
    const index = order.indexOf(fromSlug);
    let next = index;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = Math.min(order.length - 1, index + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = Math.max(0, index - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = order.length - 1;
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        onSelect(fromSlug, 'activate');
        return;
      default:
        return;
    }

    event.preventDefault();
    const nextSlug = order[next];
    onSelect(nextSlug, 'navigate');
    nodeRefs.current.get(nextSlug)?.focus();
  };

  return (
    <svg
      className="tk-bubbles"
      viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
      role="group"
      aria-label={`트렌드 키워드 ${keywords.length}개, 원 크기는 ${BUBBLE_METRIC_LABEL[metric]} 기준. 방향키로 순위 순서대로 이동합니다.`}
    >
      {leaves.map(leaf => {
        const keyword = leaf.data.keyword!;
        const isSelected = keyword.slug === selectedSlug;
        const fontSize = Math.min(20, Math.max(10, leaf.r * 0.26));
        const showName = leaf.r >= 26;
        const label = showName ? fitLabel(keyword.name, leaf.r, fontSize) : '';

        return (
          <g
            key={keyword.slug}
            ref={node => {
              if (node) nodeRefs.current.set(keyword.slug, node);
              else nodeRefs.current.delete(keyword.slug);
            }}
            className={`tk-bubble ${getTierClass(keyword.rank)}${
              isSelected ? ' is-selected' : ''
            }`}
            transform={`translate(${leaf.x} ${leaf.y})`}
            role="button"
            tabIndex={keyword.slug === focusSlug ? 0 : -1}
            aria-pressed={isSelected}
            aria-label={`${keyword.rank}위 ${keyword.name}, 리뷰 합계 ${formatCount(
              keyword.totalReviews
            )}, 수집 의류 ${formatCount(keyword.clothesCount)}개`}
            onClick={() => onSelect(keyword.slug, 'activate')}
            onKeyDown={event => moveFocus(keyword.slug, event)}
          >
            <circle className="tk-bubble__circle" r={leaf.r} />
            {leaf.r >= 14 && (
              <text
                className="tk-bubble__rank"
                y={showName ? -fontSize * 0.55 : 0}
                fontSize={showName ? fontSize * 0.72 : Math.max(9, leaf.r * 0.6)}
                dominantBaseline="central"
                textAnchor="middle"
              >
                {keyword.rank}
              </text>
            )}
            {label && (
              <text
                className="tk-bubble__name"
                y={fontSize * 0.6}
                fontSize={fontSize}
                dominantBaseline="central"
                textAnchor="middle"
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};

export default KeywordBubbleChart;
