import { selectType } from '@/feature/store/chatBubbleSlice';
import {
  searchKeywordType,
  TrendClothesRepository,
  TrendKeywordRepository,
} from '../repositories/trend.repository';
import { ClothesService } from '../services/clothes.service';
import {
  DEFAULT_COLLECT_ENGINES,
  ShoppingEngine,
} from '../services/api/shopping-engine';

// 2026.07.25 트랜드 의류 검색 키워드를 통한 의류 데이터 조회
export const searchClothesByTrendKeyword = async () => {
  // 검색쿼리 가공 및 순차 네이버 OpenAPI 요청 수행 서비스 객체 생성
  const clothesService = new ClothesService();
  const trendClothesRepository = new TrendClothesRepository();
  const trendKeywordRepository = new TrendKeywordRepository();
  // 최신 트랜드 키워드 데이터 조회
  const allTrendKeywords: searchKeywordType[] =
    await trendKeywordRepository.getTrendKeywordDocs();

  // 최신 트랜드 키워드 데이터가 없는 경우 종료
  if (allTrendKeywords.length === 0) {
    return {
      success: false,
      message: '트랜드 키워드 데이터가 없습니다.',
    };
  }

  const collectedClothes: trendClothes[] = [];

  for (const trendKeyword of allTrendKeywords) {
    try {
      // 키워드별 순차 네이버 OPEN API 트랜드 의류 검색 수행
      const currentKeywordClothes =
        await clothesService.collectClothesForKeyword(trendKeyword);

      // 키워드 검색 결과가 없는 경우 다음 키워드 검색 처리
      if (currentKeywordClothes.length === 0) {
        continue;
      }

      // 키워드별로 검색된 의류들을 DB에 순차 저장
      collectedClothes.push(...currentKeywordClothes);
    } catch (err) {
      // 트랜드 키워드 의류 데이터 수집 중 하나라도 오류 발생 시, 강제 종료
      console.error(err);
      return {
        success: false,
        message: `특정 키워드 의류 데이터 수집 중 오류가 발생하여 종료되었습니다: ${trendKeyword.name}`,
      };
    }
  }

  if (collectedClothes.length > 0) {
    try {
      await trendClothesRepository.save(collectedClothes);
    } catch (err) {
      console.error(err);
      return {
        success: false,
        message: `트랜드 키워드 의류 데이터 저장 중 오류가 발생하여 종료되었습니다: ${err}`,
      };
    }
  }

  return {
    success: true,
    message: '트랜드 키워드 의류 데이터 수집 완료',
  };
};

export type CollectStepStatus = 'pending' | 'running' | 'done' | 'empty' | 'failed';

export interface CollectStep {
  keyword: string;
  engine: ShoppingEngine;
  status: CollectStepStatus;
  count: number; // 저장된 의류 수
}

/**
 * 2026.10.25. 관리자 마이홈 > 키워드 단위 의류 수집 파이프라인
 * - Vercel Hobby 플랜 함수 실행 시간 제한으로 cron 일괄 호출 대신 클라이언트에서 키워드별로 나눠 호출
 * - 키워드마다 즉시 저장하므로 중간에 중단·실패해도 완료된 키워드 데이터는 유지
 * - SerpApi 검색은 키워드 · 엔진당 1회 (무료 플랜 월 250회 제한)
 * 2026.12.14. 검색엔진(google · naver · bing)을 선택해 키워드 × 엔진 단위로 나눠 수집
 */
export const collectClothesByKeywordSteps = async ({
  engines = DEFAULT_COLLECT_ENGINES,
  onReady,
  onStep,
  signal,
}: {
  engines?: ShoppingEngine[]; // 수집할 검색엔진 (기본: 구글)
  onReady?: (steps: CollectStep[]) => void; // 수집 대상 키워드 · 엔진 목록 확정 시 호출
  onStep?: (index: number, step: CollectStep) => void; // 단계별 상태 변경 시 호출
  signal?: AbortSignal; // 관리자 중단 요청
}) => {
  const clothesService = new ClothesService();
  const trendClothesRepository = new TrendClothesRepository();
  const allTrendKeywords = await new TrendKeywordRepository().getTrendKeywordDocs();

  if (allTrendKeywords.length === 0) {
    return { success: false, aborted: false, saved: 0, message: '트랜드 키워드 데이터가 없습니다.' };
  }

  if (engines.length === 0) {
    return { success: false, aborted: false, saved: 0, message: '수집할 검색엔진을 하나 이상 선택해 주세요.' };
  }

  // 키워드 순서대로 엔진을 묶어 실행 (중단 시 키워드 단위로 엔진 결과가 함께 남도록)
  const tasks = allTrendKeywords.flatMap(keyword => engines.map(engine => ({ keyword, engine })));

  onReady?.(
    tasks.map(({ keyword, engine }) => ({ keyword: keyword.name, engine, status: 'pending', count: 0 }))
  );

  let saved = 0;
  let failed = 0;

  for (const [index, { keyword: trendKeyword, engine }] of tasks.entries()) {
    if (signal?.aborted) {
      return { success: false, aborted: true, saved, message: `관리자 요청으로 중단되었습니다. (${saved}건 저장)` };
    }

    const base = { keyword: trendKeyword.name, engine };
    onStep?.(index, { ...base, status: 'running', count: 0 });

    // collectClothesForKeyword는 요청 실패도 빈 배열로 반환하므로 empty로 표기
    const clothes = await clothesService.collectClothesForKeyword(trendKeyword, engine);

    if (clothes.length === 0) {
      onStep?.(index, { ...base, status: 'empty', count: 0 });
      continue;
    }

    const result = await trendClothesRepository.save(clothes);

    if (!result.success) {
      failed += 1;
      onStep?.(index, { ...base, status: 'failed', count: 0 });
      continue;
    }

    saved += result.created;
    onStep?.(index, { ...base, status: 'done', count: result.created });
  }

  return {
    success: failed === 0,
    aborted: false,
    saved,
    message:
      failed === 0
        ? `트랜드 키워드 의류 데이터 ${saved}건 수집 완료`
        : `${failed}개 단계 저장 실패 (${saved}건 저장)`,
  };
};

// 2026.09.06. 챗봇 컨설팅 모드 > 사용자 설문 답변 기반 추천 의류 필터링
export const searchClothesByConsulting = async (QASelect: selectType[]) => {
  const clothesService = new TrendClothesRepository();

  try {
    const allTrendClothes: trendClothes[] =
      await clothesService.getClothesDocs();

    if (allTrendClothes.length === 0) {
      return {
        success: false,
        data: [],
        message: '조회된 트랜드 의류 데이터가 없습니다.',
      };
    }

    const filteredClothes = filterTrendClothes(allTrendClothes, QASelect);

    return {
      success: true,
      data: filteredClothes,
    };
  } catch {
    return {
      success: false,
      data: [],
      message: '트랜드 의류 데이터 조회 중 오류가 발생하여 종료되었습니다.',
    };
  }
};

interface answerSchemaType {
  category: string;
  keywordName: string;
  gender: string;
  maxPrice: number;
  priority: string;
}

/**
 * 2026.09.06. 전체 트렌드 의류 목록 기반 사용자 설문 답변별 추천 의류 필터링 함수
 * 점수 계산 알고리즘을 적용한 상위 10개 추천 의류 목록 반환
 * @param clothesList 트랜드 의류 데이터 목록
 * @param answers 사용자 설문 답변 목록
 * @returns 필터링된 트랜드 의류 데이터 목록
 */
export function filterTrendClothes(
  clothesList: trendClothes[],
  answers: selectType[]
) {
  const answerSchema: answerSchemaType = {
    category: answers[0].selectLabel, // 1번 문항 - 의류 종류
    keywordName: answers[1].selectLabel, // 2번 문항 - 트랜드 키워드
    gender: answers[2].selectLabel, // 3번 문항 - 성별
    maxPrice: parseInt(answers[3].selectLabel), // 4번 문항 - 예산 범위
    priority: answers[4].selectLabel, // 5번 문항 - 추천 상품 선별 요소
  };

  return (
    clothesList
      // 1. Hard Filtering (카테고리, 가격대 범위)
      .filter(item => {
        const matchCategory =
          !answerSchema.category || item.category === answerSchema.category;
        const matchGender =
          !answerSchema.gender ||
          inferGender(item.title) === answerSchema.gender;

        // 예산 범위 상관없음 선택 케이스 처리
        if (typeof answerSchema.maxPrice !== 'number') {
          return matchCategory && matchGender;
        }

        // 예산 범위 선택 케이스 처리
        const matchPrice = item.price <= answerSchema.maxPrice;
        return matchCategory && matchPrice && matchGender;
      })
      // 2. Score Calculation (가중치 점수 산출)
      .map(item => {
        let score = 0;

        // 키워드 일치 우대
        if (item.keywordName === answerSchema.keywordName) score += 50;

        // 우선순위 옵션에 따른 점수 산정 (Step 5 반영)
        if (answerSchema.priority === 'popular') {
          // 인기도: log(리뷰수) + 평점
          score += Math.log10(item.reviews + 1) * 20 + item.rating * 10;
        } else if (answerSchema.priority === 'value') {
          // 가성비: 가격이 낮을수록 높은 점수
          score +=
            (1 - item.price / answerSchema.maxPrice) * 50 + item.rating * 5;
        } else if (answerSchema.priority === 'rating') {
          // 평점 중심
          score += item.rating * 20 + Math.log10(item.reviews + 1) * 5;
        }

        return { ...item, matchScore: score };
      })
      // 3. 점수 내림차순 정렬 후 Top 5~10개 노출
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 10)
  );
}

// 2026.09.06. 의류 제목 기반 성별 정규식 기반 추론 함수
function inferGender(title: string): 'female' | 'male' | 'unisex' {
  if (/(여성|여아|우먼|women|ladys)/i.test(title)) return 'female';
  if (/(남성|남아|맨|men|mens)/i.test(title)) return 'male';
  return 'unisex'; // 키워드가 없으면 공용으로 간주
}
