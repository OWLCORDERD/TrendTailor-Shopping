import {
  KeywordAggregate,
  rankKeywords,
} from '@/feature/trend/jobs/keyword-ranking';

// d3 Force Directed 런타임 데이터 > 노드 배열 데이터

export interface KeywordNode {
  id: string;
  name: string;
  type: 'keyword';
  val: number;
  rank: number;
  totalReviews: number;
  clothesCount: number;
  topBrands: string[];
  brandTotalCount: number;
}

// d3 Force Directed 런타임 데이터 > 링크 배열 데이터
export interface KeywordLink {
  source: string;
  target: string;
  value: number; // 선 굵기 (공통 브랜드 수 또는 유사도 점수)
  distance: number; // D3 Force 거리 (유사도가 높을수록 짧게 설정)
}

export const GRAPH_PAGE_SIZE = 10;
export const GRAPH_MAX_RANK = 20;

export type GraphRankTier = 'top1-10' | 'top11-20';

export interface GraphProcessOptions {
  rankTier?: GraphRankTier;
}

export interface GraphProcessMeta {
  totalKeywords: number;
  rankTier: GraphRankTier;
  rankRange: { from: number; to: number };
  availableTiers: GraphRankTier[];
  nodeCount: number;
  linkCount: number;
}

export interface GraphProcessResult {
  nodes: KeywordNode[];
  links: KeywordLink[];
  meta: GraphProcessMeta;
}

const SIMILARITY_THRESHOLD = 0.15;

const RANK_TIER_RANGE: Record<
  GraphRankTier,
  { offset: number; limit: number }
> = {
  'top1-10': { offset: 0, limit: GRAPH_PAGE_SIZE },
  'top11-20': { offset: GRAPH_PAGE_SIZE, limit: GRAPH_PAGE_SIZE },
};

export class BuildGraphJob {
  /**
   * SerpApi 수집 데이터를 D3 Force Directed Graph Runtime Data로 변환
   * 기본: 리뷰 수 기준 TOP 1~10 키워드만 노출 (성능 최적화)
   */
  public process(
    clothesList: trendClothes[],
    options: GraphProcessOptions = {}
  ): GraphProcessResult {
    const rankTier = options.rankTier ?? 'top1-10';
    // 2026.12.07 순위 산정은 트렌드 키워드 페이지와 공용 모듈(keyword-ranking.ts) 사용
    const rankedKeywords = rankKeywords(clothesList);
    const availableTiers = this.getAvailableTiers(rankedKeywords.length);
    const safeTier = availableTiers.includes(rankTier)
      ? rankTier
      : availableTiers[0];

    const { offset, limit } = RANK_TIER_RANGE[safeTier];
    const visibleAggregates = rankedKeywords.slice(offset, offset + limit);

    const nodes = this.buildNodes(visibleAggregates, rankedKeywords);
    const links = this.buildLinks(visibleAggregates);

    const rankFrom = visibleAggregates[0]?.rank ?? 0;
    const rankTo = visibleAggregates[visibleAggregates.length - 1]?.rank ?? 0;

    return {
      nodes,
      links,
      meta: {
        totalKeywords: rankedKeywords.length,
        rankTier: safeTier,
        rankRange: { from: rankFrom, to: rankTo },
        availableTiers,
        nodeCount: nodes.length,
        linkCount: links.length,
      },
    };
  }

  private getAvailableTiers(totalKeywords: number): GraphRankTier[] {
    const tiers: GraphRankTier[] = ['top1-10'];

    if (totalKeywords > GRAPH_PAGE_SIZE) {
      tiers.push('top11-20');
    }

    return tiers;
  }

  private buildNodes(
    visibleAggregates: Array<KeywordAggregate & { rank: number }>,
    rankedKeywords: Array<KeywordAggregate & { rank: number }>
  ): KeywordNode[] {
    const rankLookup = new Map(
      rankedKeywords.map(item => [item.keyword, item.rank])
    );

    return visibleAggregates.map(item => ({
      id: `kw_${item.keyword}`,
      name: item.keyword,
      type: 'keyword' as const,
      rank: rankLookup.get(item.keyword) ?? item.rank,
      val: Math.max(30, 25 + Math.log10(item.totalReviews + 1) * 8),
      totalReviews: item.totalReviews,
      clothesCount: item.count,
      topBrands: Array.from(item.brands).slice(0, 5),
      brandTotalCount: item.brands.size,
    }));
  }

  /** 선택된 키워드 구간 내에서만 N x N 자카드 유사도 연산 (최대 10개 → 45쌍) */
  private buildLinks(
    visibleAggregates: Array<KeywordAggregate & { rank: number }>
  ): KeywordLink[] {
    const links: KeywordLink[] = [];
    const keywords = visibleAggregates.map(item => item.keyword);
    const brandMap = new Map(
      visibleAggregates.map(item => [item.keyword, item.brands])
    );

    for (let i = 0; i < keywords.length; i++) {
      for (let j = i + 1; j < keywords.length; j++) {
        const kwA = keywords[i];
        const kwB = keywords[j];
        const setA = brandMap.get(kwA)!;
        const setB = brandMap.get(kwB)!;

        const intersection = new Set(
          [...setA].filter(brand => setB.has(brand))
        );
        const union = new Set([...setA, ...setB]);

        if (union.size === 0) continue;

        const similarity = intersection.size / union.size;

        if (similarity >= SIMILARITY_THRESHOLD || intersection.size >= 2) {
          links.push({
            source: `kw_${kwA}`,
            target: `kw_${kwB}`,
            value: Number((similarity * 10).toFixed(1)),
            distance: Math.max(50, 200 - similarity * 150),
          });
        }
      }
    }

    return links;
  }
}
