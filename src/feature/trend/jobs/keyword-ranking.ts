/**
 * 2026.12.07 트렌드 키워드 순위 산정 공통 모듈
 * - 메인 대시보드 그래프(build-graph.jobs.ts)와 트렌드 키워드 페이지가 같은 순위를 쓰도록 집계·정렬 로직을 한곳에 둔다
 * - 순위 기준: 키워드별 수집 의류의 리뷰 수 합계 → 동률이면 수집 의류 수 → 키워드명(가나다) 순
 */

export interface KeywordAggregate {
  keyword: string;
  brands: Set<string>;
  totalReviews: number;
  count: number;
}

export interface RankedKeywordAggregate extends KeywordAggregate {
  rank: number;
}

// 화면에 그대로 노출하는 순위 산정 기준 문구 (대시보드·트렌드 페이지 공용)
export const RANKING_CRITERIA = [
  '키워드별로 수집된 의류의 리뷰 수 합계가 많은 순서로 매깁니다.',
  '리뷰 합계가 같으면 수집된 의류 수가 많은 키워드가, 그것도 같으면 키워드명 가나다순이 앞섭니다.',
  '의류는 매월 1회 키워드당 Google Shopping 검색 1회로 수집하며, 리뷰 수는 수집 시점의 값입니다.',
] as const;

/** 의류 목록 → 키워드별 브랜드·리뷰 합계·의류 수 집계 (키워드명 또는 브랜드가 없는 의류는 제외) */
export const buildKeywordAggregates = (
  clothesList: trendClothes[]
): KeywordAggregate[] => {
  const aggregateMap = new Map<string, KeywordAggregate>();

  clothesList.forEach(item => {
    const keyword = item.keywordName;
    if (!keyword || !item.brand) return;

    if (!aggregateMap.has(keyword)) {
      aggregateMap.set(keyword, {
        keyword,
        brands: new Set<string>(),
        totalReviews: 0,
        count: 0,
      });
    }

    const aggregate = aggregateMap.get(keyword)!;
    aggregate.brands.add(item.brand.trim().toLowerCase());
    aggregate.totalReviews += item.reviews || 0;
    aggregate.count += 1;
  });

  return Array.from(aggregateMap.values());
};

/** 리뷰 수 우선, 동률이면 의류 수 → 키워드명 순 */
export const sortKeywordsByRank = (
  aggregates: KeywordAggregate[]
): RankedKeywordAggregate[] =>
  [...aggregates]
    .sort((a, b) => {
      if (b.totalReviews !== a.totalReviews) {
        return b.totalReviews - a.totalReviews;
      }

      if (b.count !== a.count) {
        return b.count - a.count;
      }

      return a.keyword.localeCompare(b.keyword, 'ko');
    })
    .map((item, index) => ({
      ...item,
      rank: index + 1,
    }));

export const rankKeywords = (clothesList: trendClothes[]) =>
  sortKeywordsByRank(buildKeywordAggregates(clothesList));
