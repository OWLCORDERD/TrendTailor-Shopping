import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  DocumentData,
} from 'firebase/firestore';
import { db } from '@/shared/lib/firebase';
import { rankKeywords } from '@/feature/trend/jobs/keyword-ranking';

export type ClothesCategory = 'tops' | 'bottoms' | 'shoes';

export const CLOTHES_CATEGORIES: ClothesCategory[] = ['tops', 'bottoms', 'shoes'];

export const CLOTHES_CATEGORY_LABEL: Record<ClothesCategory, string> = {
  tops: '상의',
  bottoms: '하의',
  shoes: '신발',
};

// 사이드바에 미리 노출하는 의류 수 (전체 목록은 상세 페이지에서)
export const PREVIEW_CLOTHES_LIMIT = 8;

// 클라이언트로 내려보내는 의류 필드 (Firestore Timestamp 등 직렬화 불가 필드 제외)
export interface TrendClothesItem {
  productId: string;
  title: string;
  thumbnail: string;
  link: string;
  price: number;
  brand: string;
  category: ClothesCategory;
  rating: number;
  reviews: number;
}

export interface PriceBand {
  min: number;
  median: number;
  max: number;
  pricedCount: number; // 가격 정보가 있는 의류 수 (0원 제외)
}

export interface TrendKeywordSummary {
  slug: string;
  name: string;
  description: string;
  category: string;
  season: string[];
  aliases: string[];
  relatedStyles: { name: string; score: number }[];
  rank: number | null; // 의류가 수집되지 않은 키워드는 순위 없음
  totalReviews: number;
  clothesCount: number;
  brandCount: number;
  topBrands: string[];
  categoryCounts: Record<ClothesCategory, number>;
  priceBand: PriceBand | null;
}

export interface TrendKeywordListItem extends TrendKeywordSummary {
  previewClothes: TrendClothesItem[];
}

// 의류는 수집됐지만 이름이 일치하는 키워드 문서가 없는 그룹 (키워드명 변경·삭제 등)
export interface UnlinkedClothesGroup {
  name: string;
  rank: number;
  clothesCount: number;
}

export interface TrendKeywordListData {
  keywords: TrendKeywordListItem[]; // 순위 오름차순, 순위 없는 키워드는 뒤
  unlinkedGroups: UnlinkedClothesGroup[];
  totalClothes: number;
  latestUpdatedAt: string | null;
}

export interface TrendKeywordDetailData {
  keyword: TrendKeywordSummary;
  clothes: TrendClothesItem[]; // 리뷰 수 많은 순
}

const toDate = (value: any): Date | null => {
  if (!value) return null;
  const date =
    typeof value.toDate === 'function' ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toCategory = (value: unknown): ClothesCategory =>
  value === 'bottoms' || value === 'shoes' ? value : 'tops';

const toClothesItem = (data: DocumentData): TrendClothesItem => ({
  productId: String(data.productId ?? ''),
  title: data.title ?? '',
  thumbnail: data.thumbnail ?? '',
  link: data.link ?? '',
  price: Number(data.price) || 0,
  brand: data.brand ?? '',
  category: toCategory(data.category),
  rating: Number(data.rating) || 0,
  reviews: Number(data.reviews) || 0,
});

// 리뷰 수 → 평점 → 상품명 순 (상세 목록·미리보기 공통 정렬)
const byPopularity = (a: TrendClothesItem, b: TrendClothesItem) =>
  b.reviews - a.reviews ||
  b.rating - a.rating ||
  a.title.localeCompare(b.title, 'ko');

const buildPriceBand = (clothes: TrendClothesItem[]): PriceBand | null => {
  const prices = clothes
    .map(item => item.price)
    .filter(price => price > 0)
    .sort((a, b) => a - b);

  if (prices.length === 0) return null;

  const mid = Math.floor(prices.length / 2);
  const median =
    prices.length % 2 === 0
      ? Math.round((prices[mid - 1] + prices[mid]) / 2)
      : prices[mid];

  return {
    min: prices[0],
    median,
    max: prices[prices.length - 1],
    pricedCount: prices.length,
  };
};

const countByCategory = (clothes: TrendClothesItem[]) => {
  const counts: Record<ClothesCategory, number> = {
    tops: 0,
    bottoms: 0,
    shoes: 0,
  };
  clothes.forEach(item => {
    counts[item.category] += 1;
  });
  return counts;
};

const countBrands = (clothes: TrendClothesItem[]) => {
  const brandCounts = new Map<string, { label: string; count: number }>();
  clothes.forEach(item => {
    const label = item.brand.trim();
    if (!label) return;
    const key = label.toLowerCase();
    const prev = brandCounts.get(key);
    brandCounts.set(key, { label, count: (prev?.count ?? 0) + 1 });
  });
  return Array.from(brandCounts.values()).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ko')
  );
};

/** 키워드 문서 + 해당 키워드 의류 → 요약 (rank는 호출부에서 결정) */
const buildSummary = (
  slug: string,
  data: DocumentData,
  clothes: TrendClothesItem[],
  rank: number | null
): TrendKeywordSummary => {
  const brands = countBrands(clothes);

  return {
    slug,
    name: data.name ?? slug,
    description: data.description ?? '',
    category: data.category ?? '',
    season: Array.isArray(data.season) ? data.season : [],
    aliases: Array.isArray(data.aliases) ? data.aliases : [],
    relatedStyles: Array.isArray(data.relatedStyles)
      ? [...data.relatedStyles]
          .filter(style => style?.name)
          .map(style => ({
            name: String(style.name),
            score: Number(style.score) || 0,
          }))
          .sort((a, b) => b.score - a.score)
      : [],
    rank,
    totalReviews: clothes.reduce((sum, item) => sum + item.reviews, 0),
    clothesCount: clothes.length,
    brandCount: brands.length,
    topBrands: brands.slice(0, 5).map(brand => brand.label),
    categoryCounts: countByCategory(clothes),
    priceBand: buildPriceBand(clothes),
  };
};

/**
 * 2026.12.07 트렌드 키워드 목록 페이지 데이터 (ISR 재생성 시점에만 실행)
 * - 순위는 대시보드와 같은 공용 모듈(rankKeywords)로 계산
 * - 의류 원본은 키워드별 상위 PREVIEW_CLOTHES_LIMIT개만 내려보내고, 전체 목록은 상세 페이지에서 조회
 * - 조회 실패 시 에러를 던져 ISR이 직전 성공 페이지를 유지하도록 처리
 */
export const getTrendKeywordList = async (): Promise<TrendKeywordListData> => {
  const [clothesSnap, keywordSnap] = await Promise.all([
    getDocs(collection(db, 'clothes')),
    getDocs(collection(db, 'trend-keywords')),
  ]);

  const rawClothes = clothesSnap.docs.map(
    docSnap => docSnap.data() as trendClothes
  );
  const rankLookup = new Map(
    rankKeywords(rawClothes).map(item => [item.keyword, item.rank])
  );

  const clothesByKeyword = new Map<string, TrendClothesItem[]>();
  clothesSnap.docs.forEach(docSnap => {
    const data = docSnap.data();
    if (!data.keywordName) return;
    const list = clothesByKeyword.get(data.keywordName) ?? [];
    list.push(toClothesItem(data));
    clothesByKeyword.set(data.keywordName, list);
  });

  let latestUpdatedAt: Date | null = null;
  const docUpdatedAt = (data: DocumentData) =>
    toDate(data.updatedAt) ?? toDate(data.createdAt);

  // 같은 name을 가진 키워드 문서가 여러 개면 의류·순위는 가장 최근 갱신된 문서 하나에만 연결
  // (중복 문서가 같은 의류·순위를 나눠 갖지 않도록)
  const nameOwner = new Map<string, { slug: string; time: number }>();
  keywordSnap.docs.forEach(docSnap => {
    const data = docSnap.data();
    const time = docUpdatedAt(data)?.getTime() ?? 0;
    const owner = nameOwner.get(data.name);
    if (!owner || time > owner.time) {
      nameOwner.set(data.name, { slug: docSnap.id, time });
    }
  });

  const keywords: TrendKeywordListItem[] = keywordSnap.docs.map(docSnap => {
    const data = docSnap.data();
    const updatedAt = docUpdatedAt(data);
    if (updatedAt && (!latestUpdatedAt || updatedAt > latestUpdatedAt)) {
      latestUpdatedAt = updatedAt;
    }

    const isOwner = nameOwner.get(data.name)?.slug === docSnap.id;
    const clothes = isOwner
      ? [...(clothesByKeyword.get(data.name) ?? [])].sort(byPopularity)
      : [];
    const summary = buildSummary(
      docSnap.id,
      data,
      clothes,
      isOwner ? (rankLookup.get(data.name) ?? null) : null
    );

    return {
      ...summary,
      previewClothes: clothes.slice(0, PREVIEW_CLOTHES_LIMIT),
    };
  });

  keywords.sort((a, b) => {
    if (a.rank === null && b.rank === null) {
      return a.name.localeCompare(b.name, 'ko');
    }
    if (a.rank === null) return 1;
    if (b.rank === null) return -1;
    return a.rank - b.rank;
  });

  const unlinkedGroups: UnlinkedClothesGroup[] = Array.from(
    clothesByKeyword.entries()
  )
    .filter(([name]) => !nameOwner.has(name) && rankLookup.has(name))
    .map(([name, clothes]) => ({
      name,
      rank: rankLookup.get(name)!,
      clothesCount: clothes.length,
    }))
    .sort((a, b) => a.rank - b.rank);

  return {
    keywords,
    unlinkedGroups,
    totalClothes: clothesSnap.size,
    latestUpdatedAt: (latestUpdatedAt as Date | null)?.toISOString() ?? null,
  };
};

/**
 * 2026.12.07 트렌드 키워드 상세 페이지 데이터
 * - 키워드 문서 1건 + 해당 키워드 의류만 조회 (의류 컬렉션 전체를 읽지 않음)
 * - 전체 순위는 모든 키워드의 의류가 필요하므로 상세에서는 계산하지 않고 목록 페이지로 연결
 */
export const getTrendKeywordDetail = async (
  slug: string
): Promise<TrendKeywordDetailData | null> => {
  const keywordSnap = await getDoc(doc(db, 'trend-keywords', slug));
  if (!keywordSnap.exists()) return null;

  const data = keywordSnap.data();
  const [clothesSnap, sameNameSnap] = await Promise.all([
    getDocs(
      query(collection(db, 'clothes'), where('keywordName', '==', data.name))
    ),
    getDocs(
      query(collection(db, 'trend-keywords'), where('name', '==', data.name))
    ),
  ]);

  // 목록과 같은 규칙: 같은 name의 문서가 여러 개면 가장 최근 갱신된 문서만 의류를 가짐
  const timeOf = (value: DocumentData) =>
    (toDate(value.updatedAt) ?? toDate(value.createdAt))?.getTime() ?? 0;
  const owner = sameNameSnap.docs.reduce<{ id: string; time: number } | null>(
    (best, docSnap) => {
      const time = timeOf(docSnap.data());
      return !best || time > best.time ? { id: docSnap.id, time } : best;
    },
    null
  );
  const isOwner = !owner || owner.id === keywordSnap.id;

  const clothes = isOwner
    ? clothesSnap.docs
        .map(docSnap => toClothesItem(docSnap.data()))
        .sort(byPopularity)
    : [];

  return {
    keyword: buildSummary(keywordSnap.id, data, clothes, null),
    clothes,
  };
};

/** 상세 페이지 정적 생성·사이트맵용 키워드 slug 목록 */
export const getTrendKeywordSlugs = async (): Promise<string[]> => {
  const keywordSnap = await getDocs(collection(db, 'trend-keywords'));
  return keywordSnap.docs.map(docSnap => docSnap.id);
};
