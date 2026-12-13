// services/api/serpApi.service.ts
import {
  buildShoppingQuery,
  EngineResponseMeta,
  NormalizedShoppingItem,
  ShoppingEngine,
} from './shopping-engine';

export interface TrendKeywordItem {
  name: string; // 예: "블록코어"
  aliases: string[]; // 예: ["Blockcore", "Sportism"]
  // ... 기타 필드
}

export type ClothesSubCategory = 'tops' | 'bottoms' | 'shoes';

export interface ShoppingSearchResult {
  success: boolean;
  engine: ShoppingEngine;
  query: string;
  clothesData: (NormalizedShoppingItem & { subCategory: ClothesSubCategory })[];
  meta: EngineResponseMeta | null;
  message?: string;
}

export default class SerpApiService {
  /**
   * 영문 및 한글 상품명 대응 카테고리(tops, bottoms, shoes) 자동 분류
   */
  private classifySubCategory(title: string): ClothesSubCategory {
    const t = title.toLowerCase();

    // 신발 (Shoes)
    if (/(shoes|sneakers|boots|loafers|sandals|mules|slides|신발|운동화|스니커즈|부츠|로퍼)/.test(t)) {
      return 'shoes';
    }
    // 하의 (Bottoms)
    if (/(pants|trousers|denim|jeans|skirt|shorts|slacks|sweatpants|팬츠|바지|데님|스커트|치마|쇼츠)/.test(t)) {
      return 'bottoms';
    }
    // 기본값: 상의 (Tops - jacket, shirt, hoodie, tee, coat 등)
    return 'tops';
  }

  /**
   * 검색어를 그대로 지정해 엔진 1개 조회 (관리자 엔진 비교 도구용)
   * 응답은 서버 라우트에서 공통 스키마로 정규화되어 온다.
   */
  async searchByQuery(query: string, engine: ShoppingEngine): Promise<ShoppingSearchResult> {
    try {
      const params = new URLSearchParams({ q: query, engine });
      const response = await fetch(`/api/serpApi?${params.toString()}`);
      const data = await response.json();

      if (!data.success) {
        return {
          success: false,
          engine,
          query,
          clothesData: [],
          meta: null,
          message: data.message,
        };
      }

      const items: NormalizedShoppingItem[] = data.clothesData ?? [];

      return {
        success: true,
        engine,
        query,
        clothesData: items.map(item => ({
          ...item,
          subCategory: this.classifySubCategory(item.title),
        })),
        meta: data.meta ?? null,
      };
    } catch (err) {
      console.error(`검색 요청 중 오류 발생 [${engine}] ${query}: ${err}`);
      return {
        success: false,
        engine,
        query,
        clothesData: [],
        meta: null,
        message: String(err),
      };
    }
  }

  /**
   * 트렌드 키워드 1개를 엔진 1개로 검색 (키워드 · 엔진당 SerpApi 검색 1회)
   * 검색어 언어는 엔진별 설정을 따른다. (buildShoppingQuery)
   */
  async searchShopping(keyword: TrendKeywordItem, engine: ShoppingEngine = 'google') {
    return this.searchByQuery(buildShoppingQuery(keyword, engine), engine);
  }
}
