import type { Metadata } from 'next';
import 'styles/trend.scss';
import { getTrendKeywordList } from '@/feature/trend/services/trend-keyword.service';
import TrendKeywordExplorer from '@/component/Trend/Keyword/TrendKeywordExplorer';
import RankingCriteria from '@/component/Trend/Keyword/RankingCriteria';
import {
  formatCount,
  formatDate,
} from '@/component/Trend/Keyword/format';

export const metadata: Metadata = {
  title: '트렌드 키워드',
  description:
    '매월 수집한 패션 트렌드 키워드를 리뷰 합계 순위로 정리하고, 키워드별 가격대와 관련 스타일, 인기 의류를 함께 보여줍니다.',
};

// 2026.12.07 메인 대시보드와 같은 ISR 주기. 관리자 수집 완료 시 revalidateDashboard에서 함께 갱신
export const revalidate = 86400;

const TrendPage = async () => {
  const { keywords, unlinkedGroups, totalClothes, latestUpdatedAt } =
    await getTrendKeywordList();

  const ranked = keywords.filter(keyword => keyword.rank !== null);
  const unranked = keywords.filter(keyword => keyword.rank === null);
  const updatedLabel = formatDate(latestUpdatedAt);

  return (
    <div className="trend-keyword">
      {/* 페이지 h1은 레이아웃 BreadCrumb이 렌더링하므로 여기서는 설명과 요약 수치만 표시
          전역 header 스타일(sticky)과 겹치지 않도록 div 사용 */}
      <div className="tk-page-head">
        <div className="tk-page-head__text">
          <p className="tk-page-head__lead">
            원을 눌러 키워드의 가격대, 관련 스타일, 인기 의류를 확인하세요.
          </p>
        </div>
        <dl className="tk-page-head__stats">
          <div>
            <dt>키워드</dt>
            <dd>{formatCount(keywords.length)}개</dd>
          </div>
          <div>
            <dt>수집 의류</dt>
            <dd>{formatCount(totalClothes)}개</dd>
          </div>
          {updatedLabel && (
            <div>
              <dt>최근 갱신</dt>
              <dd>
                <time dateTime={latestUpdatedAt!}>{updatedLabel}</time>
              </dd>
            </div>
          )}
        </dl>
      </div>

      {ranked.length > 0 ? (
        <TrendKeywordExplorer keywords={ranked} />
      ) : (
        <div className="tk-panel tk-empty-state">
          <h2 className="tk-section-title">아직 집계된 키워드가 없습니다</h2>
          <p className="tk-note">
            이번 달 의류 수집이 끝나면 키워드 순위와 의류가 이곳에 표시됩니다.
          </p>
        </div>
      )}

      <div className="tk-footnotes">
        <RankingCriteria />
        {unranked.length > 0 && (
          <p className="tk-note">
            연결된 의류가 없는 키워드 {formatCount(unranked.length)}개(
            {unranked.map(keyword => keyword.name).join(', ')})는 순위에서
            제외했습니다.
          </p>
        )}
        {unlinkedGroups.length > 0 && (
          <p className="tk-note">
            수집된 의류가 있지만 키워드 정보와 연결되지 않은 항목(
            {unlinkedGroups
              .map(group => `${group.rank}위 ${group.name}`)
              .join(', ')}
            )은 목록에 표시하지 않아 순위 번호가 비어 있을 수 있습니다.
          </p>
        )}
      </div>
    </div>
  );
};

export default TrendPage;
