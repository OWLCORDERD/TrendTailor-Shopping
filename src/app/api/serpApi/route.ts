import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { getJson } from 'serpapi';
import {
  buildEngineParams,
  collectRawKeys,
  EngineResponseMeta,
  isShoppingEngine,
  normalizeShoppingResults,
  ShoppingEngine,
} from '@/feature/trend/services/api/shopping-engine';

/**
 * 2026.12.14. 검색엔진별 쇼핑 결과 조회
 * - GET /api/serpApi?q=검색어&engine=google|naver|bing (engine 생략 시 google)
 * - 엔진마다 응답 필드가 달라 서버에서 공통 스키마(NormalizedShoppingItem)로 정규화해 반환
 * - 요청 1회 = SerpApi 검색 1회 (1시간 내 같은 파라미터 재요청은 SerpApi 캐시로 차감되지 않음)
 */
export async function GET(req: NextRequest) {
  // 2026.10.25: 클라이언트(관리자 마이홈)에서 수집 파이프라인을 호출하므로
  // SerpApi 월 검색 한도 보호를 위해 서버에서 관리자 세션을 다시 검증
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  if (token?.role !== 'admin') {
    return NextResponse.json(
      { success: false, message: '관리자 권한이 필요합니다.' },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const keywordQuery = searchParams.get('q')?.trim() ?? '';
  const engineParam = searchParams.get('engine') ?? 'google';
  const serpApiKey = process.env.SERPAPI_KEY ?? '';

  if (keywordQuery === '' || serpApiKey === '') {
    return NextResponse.json(
      {
        success: false,
        message: '키워드 검색 쿼리 또는 SerpApi 키는 필수입니다.',
      },
      { status: 400 }
    );
  }

  // 허용 목록 외 엔진은 SerpApi로 넘기지 않음 (임의 엔진 호출로 검색 한도 소모 방지)
  if (!isShoppingEngine(engineParam)) {
    return NextResponse.json(
      { success: false, message: `지원하지 않는 검색엔진입니다: ${engineParam}` },
      { status: 400 }
    );
  }

  const engine: ShoppingEngine = engineParam;

  try {
    const response = await getJson({
      ...buildEngineParams(engine, keywordQuery),
      api_key: serpApiKey,
    });

    const rawResults = response['shopping_results'];
    const clothesData = normalizeShoppingResults(engine, rawResults);
    const metadata = response['search_metadata'] ?? {};

    const meta: EngineResponseMeta = {
      engine,
      query: keywordQuery,
      resultCount: clothesData.length,
      rawKeys: collectRawKeys(rawResults),
      rawSample: Array.isArray(rawResults) && rawResults.length > 0 ? rawResults[0] : null,
      searchId: typeof metadata.id === 'string' ? metadata.id : '',
      totalTimeTaken:
        typeof metadata.total_time_taken === 'number' ? metadata.total_time_taken : null,
      // 결과가 없을 때 SerpApi는 응답 본문의 error 필드로 사유를 알려 줌
      error: typeof response['error'] === 'string' ? response['error'] : '',
    };

    // 검색 결과가 없는 경우에도 성공 응답 반환 (빈 배열)
    return NextResponse.json({ success: true, clothesData, meta });
  } catch (err) {
    console.error(`SerpApi 요청 오류 [${engine}] ${keywordQuery}`, err);
    return NextResponse.json({
      success: false,
      clothesData: [],
      message: err instanceof Error ? err.message : 'SerpApi 요청 중 오류가 발생했습니다.',
    });
  }
}
