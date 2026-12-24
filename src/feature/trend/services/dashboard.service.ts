import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/shared/lib/firebase';
import {
  BuildKpiJob,
  KpiCard,
  KpiKeywordDoc,
} from '@/feature/trend/jobs/build-kpi.jobs';
import {
  BuildGraphJob,
  GraphProcessResult,
  GraphRankTier,
} from '@/feature/trend/jobs/build-graph.jobs';

export interface DashboardHeaderStats {
  keywordCount: number;
  itemCount: number;
  latestUpdatedAt: string | null; // 키워드 문서 updatedAt(없으면 createdAt) 최신값 ISO 문자열
}

// 표지에 싣는 1위 키워드의 대표 의류 (리뷰 수가 가장 많은 상품)
export type DashboardCover = Pick<
  trendClothes,
  'title' | 'brand' | 'thumbnail' | 'link'
>;

// AI 컨설팅 영역의 상담 예시 (실제 수집된 바지 3벌)
export interface ConsultingSample {
  keyword: string | null; // 미니멀 계열 키워드에서 골랐으면 키워드명, 전체에서 골랐으면 null
  items: Pick<
    trendClothes,
    'productId' | 'title' | 'thumbnail' | 'link' | 'price' | 'reviews'
  >[];
}

export type MagazineItem = Pick<
  trendClothes,
  'title' | 'thumbnail' | 'link' | 'price'
>;

export interface DashboardData {
  cover: DashboardCover | null;
  magazineItems: Record<string, MagazineItem[]>; // 키워드명별 지면에 실을 상품 후보
  consulting: ConsultingSample | null;
  kpiCards: KpiCard[];
  headerStats: DashboardHeaderStats;
  graphTiers: Partial<Record<GraphRankTier, GraphProcessResult>>;
}

// Firestore Timestamp · Date · 문자열 > Date 변환 (변환 불가 시 null)
const toDate = (value: any): Date | null => {
  if (!value) return null;
  const date =
    typeof value.toDate === 'function' ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const byReviews = (a: trendClothes, b: trendClothes) =>
  (b.reviews || 0) - (a.reviews || 0) || (b.rating || 0) - (a.rating || 0);

// shortcut: 수집 카테고리가 부정확해(운동화·텀블러가 상의) 상품명으로 거름, 카테고리 분류를 고치면 제거
const NOT_GARMENT =
  /shoe|sneaker|boot|jordan|air force|air zoom|samba|cloudtilt|old skool|vans|new balance|gore-tex sneakers|martens|loafer|sandal|bottle|rambler|tumbler|backpack|\bbag\b|glasses|wayfarer|ray-ban|earring|necklace|watch|casio|perfume|detergent|laundry|\bhat\b|\bcap\b|beanie|sock|\bdog\b|\bbra\b|brief|underwear|lingerie|bodysuit|thong|skims|chantelle|seamless|sculpt|신발|운동화|시계|향수|가방|모자|안경|양말|브라|팬티/i;
// 상품명에 옷 종류가 적힌 상품을 먼저 후보로 쓴다
const GARMENT =
  /jacket|jkt|coat|parka|hoodie|sweater|sweatshirt|cardigan|crewneck|fleece|shirt|\btee\b|polo|blouse|dress|skirt|vest|pants?\b|trouser|jeans?\b|denim|shorts|leggings?|overalls|자켓|재킷|코트|후드|니트|셔츠|티셔츠|블라우스|원피스|스커트|바지|팬츠|데님/i;
const PANTS = /pants?\b|trouser|jeans?\b|denim|chino|slacks|바지|팬츠|슬랙스|청바지/i;
const NOT_PANTS = /short|jacket|shirt|skirt|dress|반바지|자켓|재킷|셔츠|치마|스커트/i;

const MAGAZINE_ITEM_LIMIT = 8;

const pickMagazineItems = (
  clothesList: trendClothes[],
  keywords: string[]
): DashboardData['magazineItems'] => {
  const items: DashboardData['magazineItems'] = Object.fromEntries(
    keywords.map(keyword => [keyword, []])
  );

  const isGarment = (item: trendClothes) => Number(GARMENT.test(item.title));
  const ordered = [...clothesList].sort(
    (a, b) => isGarment(b) - isGarment(a) || byReviews(a, b)
  );

  ordered.forEach(item => {
    const list = Object.hasOwn(items, item.keywordName)
      ? items[item.keywordName]
      : null;
    if (!list || !item.brand || !item.thumbnail) return;
    if (list.length >= MAGAZINE_ITEM_LIMIT) return;
    if (NOT_GARMENT.test(item.title) || list.some(other => other.thumbnail === item.thumbnail)) return;
    const { title, thumbnail, link, price } = item;
    list.push({ title, thumbnail, link, price });
  });

  return items;
};

const pickConsulting = (
  clothesList: trendClothes[]
): ConsultingSample | null => {
  const pants = clothesList
    .filter(
      item =>
        item.thumbnail &&
        item.price &&
        PANTS.test(item.title) &&
        !NOT_PANTS.test(item.title) &&
        !NOT_GARMENT.test(item.title)
    )
    .sort(byReviews);

  // 같은 브랜드가 겹치지 않게 3벌
  const pickThree = (list: trendClothes[]) =>
    list
      .filter(
        (item, index) =>
          list.findIndex(other => other.brand === item.brand) === index
      )
      .slice(0, 3);

  const minimal = pickThree(
    pants.filter(item => item.keywordName?.startsWith('미니멀'))
  );
  const picked = minimal.length === 3 ? minimal : pickThree(pants);
  if (picked.length < 3) return null;

  return {
    keyword: picked === minimal ? minimal[0].keywordName : null,
    items: picked.map(
      ({ productId, title, thumbnail, link, price, reviews }) => ({
        productId,
        title,
        thumbnail,
        link,
        price,
        reviews: reviews || 0,
      })
    ),
  };
};

const pickCover = (
  clothesList: trendClothes[],
  keyword?: string
): DashboardCover | null => {
  const [top] = clothesList
    .filter(item => item.keywordName === keyword && item.brand && item.thumbnail)
    .sort(byReviews);
  if (!top) return null;

  const { title, brand, thumbnail, link } = top;
  return { title, brand, thumbnail, link };
};

/**
 * 2026.11.01 메인 대시보드 데이터 서버 집계 (ISR 재생성 시점에만 실행)
 * - Firestore 조회 후 KPI · 헤더 통계 · 랭킹 구간별 그래프 데이터까지 서버에서 계산
 * - 의류 원본 목록은 클라이언트로 내려보내지 않아 RSC payload 축소
 * - 조회 실패 시 에러를 그대로 던져, ISR이 빈 데이터 대신 직전 성공 페이지를 유지하도록 처리
 */
export const getDashboardData = async (): Promise<DashboardData> => {
  const [clothesSnap, keywordSnap] = await Promise.all([
    getDocs(collection(db, 'clothes')),
    getDocs(collection(db, 'trend-keywords')),
  ]);

  const clothesList = clothesSnap.docs.map(
    docSnap => docSnap.data() as trendClothes
  );

  const keywordDocs: KpiKeywordDoc[] = [];
  let latestUpdatedAt: Date | null = null;

  keywordSnap.docs.forEach(docSnap => {
    const data = docSnap.data();
    const createdAt = toDate(data.createdAt);
    const updatedAt = toDate(data.updatedAt) ?? createdAt;

    keywordDocs.push({ name: data.name ?? '', createdAt });

    if (updatedAt && (!latestUpdatedAt || updatedAt > latestUpdatedAt)) {
      latestUpdatedAt = updatedAt;
    }
  });

  // 기본 구간(TOP 1-10) 계산 후, 노출 가능한 나머지 구간도 미리 계산해 select 전환 시 재연산 방지
  const buildGraphJob = new BuildGraphJob();
  const defaultGraph = buildGraphJob.process(clothesList, {
    rankTier: 'top1-10',
  });
  const graphTiers: DashboardData['graphTiers'] = {
    [defaultGraph.meta.rankTier]: defaultGraph,
  };

  defaultGraph.meta.availableTiers
    .filter(tier => tier !== defaultGraph.meta.rankTier)
    .forEach(tier => {
      graphTiers[tier] = buildGraphJob.process(clothesList, { rankTier: tier });
    });

  return {
    cover: pickCover(clothesList, defaultGraph.nodes[0]?.name),
    magazineItems: pickMagazineItems(
      clothesList,
      Object.values(graphTiers).flatMap(tier => tier.nodes.map(n => n.name))
    ),
    consulting: pickConsulting(clothesList),
    kpiCards: new BuildKpiJob().process(clothesList, keywordDocs),
    headerStats: {
      keywordCount: keywordSnap.size,
      itemCount: clothesSnap.size,
      latestUpdatedAt: (latestUpdatedAt as Date | null)?.toISOString() ?? null,
    },
    graphTiers,
  };
};
