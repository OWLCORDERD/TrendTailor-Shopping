import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import 'styles/trend.scss';
import {
  getTrendKeywordDetail,
  getTrendKeywordSlugs,
} from '@/feature/trend/services/trend-keyword.service';
import KeywordClothesBrowser from '@/component/Trend/Keyword/KeywordClothesBrowser';
import {
  KeywordPriceMix,
  KeywordStats,
  KeywordTags,
} from '@/component/Trend/Keyword/KeywordFacts';
import RankingCriteria from '@/component/Trend/Keyword/RankingCriteria';

interface PageProps {
  params: Promise<{ slug: string }>;
}

// 2026.12.07 목록 페이지와 같은 ISR 주기. 빌드 이후 추가된 키워드는 첫 요청 시 생성(dynamicParams 기본값 true)
export const revalidate = 86400;

// generateMetadata와 페이지 본문이 같은 요청에서 Firestore를 한 번만 조회하도록 메모이즈
const loadDetail = cache((slug: string) => getTrendKeywordDetail(slug));

export const generateStaticParams = async () => {
  const slugs = await getTrendKeywordSlugs();
  return slugs.map(slug => ({ slug }));
};

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> => {
  const { slug } = await params;
  const detail = await loadDetail(decodeURIComponent(slug));
  if (!detail) return { title: '트렌드 키워드' };

  const { keyword } = detail;
  return {
    title: `${keyword.name} 트렌드 키워드`,
    description:
      keyword.description ||
      `${keyword.name} 키워드로 수집한 의류 ${keyword.clothesCount}개의 가격대와 관련 스타일을 확인하세요.`,
  };
};

const TrendDetailPage = async ({ params }: PageProps) => {
  const { slug } = await params;
  const detail = await loadDetail(decodeURIComponent(slug));
  if (!detail) notFound();

  const { keyword, clothes } = detail;

  return (
    <div className="trend-keyword trend-keyword--detail">
      <nav className="tk-back" aria-label="트렌드 키워드 이동">
        <Link href={`/trend?k=${encodeURIComponent(keyword.slug)}`}>
          트렌드 키워드 목록
        </Link>
      </nav>

      <div className="tk-detail-head">
        <div className="tk-detail-head__text">
          {keyword.category && (
            <p className="tk-sidebar__category">{keyword.category}</p>
          )}
          {/* 레이아웃 BreadCrumb이 페이지 h1을 렌더링하므로 키워드명은 h2 */}
          <h2 className="tk-page-head__title">{keyword.name}</h2>
          {keyword.description && (
            <p className="tk-page-head__desc">{keyword.description}</p>
          )}
        </div>
        <KeywordStats keyword={keyword} />
      </div>

      <div className="tk-detail-facts">
        <div className="tk-panel">
          <KeywordPriceMix keyword={keyword} />
        </div>
        <div className="tk-panel">
          <KeywordTags keyword={keyword} />
        </div>
      </div>

      {clothes.length > 0 ? (
        <KeywordClothesBrowser
          clothes={clothes}
          categoryCounts={keyword.categoryCounts}
        />
      ) : (
        <div className="tk-panel tk-empty-state">
          <h2 className="tk-section-title">수집된 의류가 없습니다</h2>
          <p className="tk-note">
            다음 월간 수집 이후 이 키워드의 의류가 표시됩니다.
          </p>
        </div>
      )}

      <div className="tk-footnotes">
        <RankingCriteria />
        <p className="tk-note">
          이 키워드의 전체 순위는{' '}
          <Link
            className="tk-inline-link"
            href={`/trend?k=${encodeURIComponent(keyword.slug)}`}
          >
            트렌드 키워드 목록
          </Link>
          에서 다른 키워드와 함께 확인할 수 있습니다.
        </p>
      </div>
    </div>
  );
};

export default TrendDetailPage;
