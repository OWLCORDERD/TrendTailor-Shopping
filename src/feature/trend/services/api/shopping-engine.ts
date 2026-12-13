/**
 * 2026.12.14. SerpApi 다중 검색엔진 공통 모듈
 * - 엔진별 요청 파라미터와 응답 필드가 달라 서버 라우트에서 공통 스키마로 정규화한다.
 * - serpapi 패키지를 import 하지 않으므로 서버 라우트와 클라이언트(관리자 화면) 모두에서 쓸 수 있다.
 *
 * 엔진별 차이 (SerpApi 공식 문서 기준, 2026-12 확인)
 * | 엔진   | engine 값        | 검색어 키 | 상품 ID     | 판매처    | 리뷰 수          |
 * | google | google_shopping  | q         | product_id  | source    | 숫자             |
 * | naver  | naver (통합검색) | query     | 없음        | stores    | 숫자             |
 * | bing   | bing_shopping    | q         | 없음        | seller    | 문자열("5K+")   |
 * 네이버는 쇼핑 전용 엔진이 없어 통합검색 응답의 shopping_results를 쓴다.
 */

export type ShoppingEngine = 'google' | 'naver' | 'bing';

export const SHOPPING_ENGINES: ShoppingEngine[] = ['google', 'naver', 'bing'];

export const ENGINE_LABEL: Record<ShoppingEngine, string> = {
  google: 'Google Shopping',
  naver: '네이버',
  bing: 'Bing Shopping',
};

// 파이프라인 기본 수집 엔진 (엔진 비교 기록 후 확정 전까지는 기존 구글만 유지)
export const DEFAULT_COLLECT_ENGINES: ShoppingEngine[] = ['google'];

/**
 * 파이프라인 검색어 언어
 * - google · bing: 기존 수집 결과와 비교할 수 있도록 영문 alias 쿼리 유지
 * - naver: 국내 검색엔진이므로 한글 키워드명 사용
 * 엔진 비교 결과에 따라 조정한다. (TT-SVC-4 한국 시장 쿼리 전환)
 */
const ENGINE_QUERY_LANG: Record<ShoppingEngine, 'en' | 'ko'> = {
  google: 'en',
  naver: 'ko',
  bing: 'en',
};

export const isShoppingEngine = (value: unknown): value is ShoppingEngine =>
  typeof value === 'string' && (SHOPPING_ENGINES as string[]).includes(value);

interface keywordQuerySource {
  name: string;
  aliases?: string[];
}

// 키워드 1개 · 엔진 1개당 검색어 1개 (SerpApi 검색 예산 보호)
export const buildShoppingQuery = (keyword: keywordQuerySource, engine: ShoppingEngine) => {
  const englishAlias = keyword.aliases?.find(alias => /^[A-Za-z0-9\s-]+$/.test(alias));

  if (ENGINE_QUERY_LANG[engine] === 'en' && englishAlias) {
    return `${englishAlias} fashion`;
  }

  return `${keyword.name} 패션`;
};

// SerpApi getJson 요청 파라미터 (api_key 제외)
export const buildEngineParams = (engine: ShoppingEngine, query: string) => {
  switch (engine) {
    case 'naver':
      return { engine: 'naver', query, where: 'nexearch' };
    case 'bing':
      // mkt와 cc는 함께 쓸 수 없음. 한국 시장 결과가 나오는지는 엔진 비교에서 확인
      return { engine: 'bing_shopping', q: query, mkt: 'ko-KR' };
    case 'google':
    default:
      return {
        engine: 'google_shopping',
        q: query,
        location: 'South Korea',
        hl: 'ko',
        gl: 'kr',
      };
  }
};

// 엔진 공통 상품 스키마 (DB 저장 직전 형태는 clothes.service에서 trendClothes로 변환)
export interface NormalizedShoppingItem {
  engine: ShoppingEngine;
  productId: string;
  title: string;
  link: string;
  thumbnail: string;
  price: number;
  priceText: string; // 원본 가격 표기 (통화 확인용)
  seller: string;
  sellerIcon: string;
  rating: number;
  reviews: number;
}

type rawItem = Record<string, unknown>;

const asString = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const asNumber = (value: unknown) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return 0;

  const parsed = Number(value.replace(/[^0-9.]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * 리뷰 수 문자열 파싱
 * 예: 1234, "1,234", "(1,234)", "5K+", "1.2M", "1.2만"
 */
export const parseCount = (value: unknown) => {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value) : 0;
  if (typeof value !== 'string') return 0;

  const match = value.replace(/,/g, '').match(/([0-9]+(?:\.[0-9]+)?)\s*([kKmM만천]?)/);
  if (!match) return 0;

  const base = Number(match[1]);
  const unit = { k: 1e3, K: 1e3, m: 1e6, M: 1e6, 천: 1e3, 만: 1e4 }[match[2]] ?? 1;

  return Math.round(base * unit);
};

// 네이버 stores는 문자열 또는 배열(문자열/객체)일 수 있어 첫 판매처 이름만 사용
const pickStoreName = (value: unknown): string => {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value) && value.length > 0) return pickStoreName(value[0]);
  if (value && typeof value === 'object') {
    const store = value as rawItem;
    return asString(store.name) || asString(store.title);
  }
  return '';
};

/**
 * 상품 ID가 없는 엔진(네이버 · 빙)의 문서 ID 생성
 * - 링크에는 검색마다 바뀌는 추적 파라미터가 붙을 수 있어 판매처 + 상품명 기준으로 만든다.
 * - FNV-1a 32bit 두 번(시드 다름)으로 64bit 수준의 충돌 여유 확보
 * - Firestore 문서 ID에 '/'가 들어가지 않도록 base36 문자열만 사용
 */
const fnv1a = (value: string, seed: number) => {
  let hash = seed;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
};

const buildStableId = (engine: ShoppingEngine, seller: string, title: string, link: string) => {
  const basis = `${seller}|${title}`.toLowerCase().replace(/\s+/g, ' ');
  const source = basis === '|' ? link : basis;
  return `${engine}_${fnv1a(source, 0x811c9dc5)}${fnv1a(source, 0x01000193)}`;
};

const normalizeItem = (engine: ShoppingEngine, item: rawItem): NormalizedShoppingItem | null => {
  const title = asString(item.title);
  if (!title) return null;

  if (engine === 'google') {
    const seller = asString(item.source);
    const link = asString(item.product_link) || asString(item.link);
    return {
      engine,
      // 기존 수집 문서와 ID를 맞추기 위해 구글은 product_id를 그대로 사용
      productId: asString(item.product_id) || buildStableId(engine, seller, title, link),
      title,
      link,
      thumbnail: asString(item.thumbnail) || asString(item.serpapi_thumbnail),
      price: asNumber(item.extracted_price ?? item.price),
      priceText: asString(item.price),
      seller,
      sellerIcon: asString(item.source_icon),
      rating: asNumber(item.rating),
      reviews: parseCount(item.reviews),
    };
  }

  if (engine === 'naver') {
    const seller = pickStoreName(item.stores);
    const link = asString(item.link);
    return {
      engine,
      productId: buildStableId(engine, seller, title, link),
      title,
      link,
      thumbnail: asString(item.thumbnail),
      price: asNumber(item.price),
      priceText: String(item.price ?? ''),
      seller,
      sellerIcon: '',
      rating: asNumber(item.rating),
      reviews: parseCount(item.reviews),
    };
  }

  // bing
  const seller = asString(item.seller);
  const link = asString(item.external_link) || asString(item.link);
  const thumbnails = Array.isArray(item.thumbnails) ? item.thumbnails : [];
  return {
    engine,
    productId: buildStableId(engine, seller, title, link),
    title,
    link,
    thumbnail: asString(thumbnails[0]) || asString(item.thumbnail),
    price: asNumber(item.extracted_price ?? item.price),
    priceText: asString(item.price),
    seller,
    sellerIcon: '',
    rating: asNumber(item.rating),
    reviews: parseCount(item.reviews),
  };
};

export const normalizeShoppingResults = (engine: ShoppingEngine, results: unknown) => {
  if (!Array.isArray(results)) return [];

  return results
    .map(item => (item && typeof item === 'object' ? normalizeItem(engine, item as rawItem) : null))
    .filter((item): item is NormalizedShoppingItem => item !== null);
};

// 엔진 응답 비교용 지표 (TT-SVC-1 기록 항목)
export interface EngineResponseMeta {
  engine: ShoppingEngine;
  query: string;
  resultCount: number; // 정규화 후 상품 수
  rawKeys: string[]; // 원본 상품 항목에 등장한 필드 전체 (필드 매핑표 작성용)
  rawSample: rawItem | null; // 원본 첫 상품 (통화 · 링크 형식 확인용)
  searchId: string;
  totalTimeTaken: number | null; // SerpApi가 보고한 처리 시간(초)
  error: string; // SerpApi가 응답 본문에 담은 오류 메시지 (결과 없음 등)
}

export const collectRawKeys = (results: unknown) => {
  if (!Array.isArray(results)) return [];

  const keys = new Set<string>();
  for (const item of results) {
    if (item && typeof item === 'object') Object.keys(item).forEach(key => keys.add(key));
  }
  return Array.from(keys).sort();
};

// 응답 비교 지표: 필드가 채워진 비율, 한글 상품명 비율
export const summarizeItems = (items: NormalizedShoppingItem[]) => {
  const total = items.length;
  const ratio = (count: number) => (total === 0 ? 0 : count / total);

  return {
    total,
    koreanTitleRatio: ratio(items.filter(item => /[가-힣]/.test(item.title)).length),
    fill: {
      price: ratio(items.filter(item => item.price > 0).length),
      seller: ratio(items.filter(item => item.seller !== '').length),
      thumbnail: ratio(items.filter(item => item.thumbnail !== '').length),
      rating: ratio(items.filter(item => item.rating > 0).length),
      reviews: ratio(items.filter(item => item.reviews > 0).length),
      link: ratio(items.filter(item => item.link !== '').length),
    },
  };
};
