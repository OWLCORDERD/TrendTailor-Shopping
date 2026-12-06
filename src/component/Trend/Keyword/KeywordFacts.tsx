import {
  CLOTHES_CATEGORIES,
  CLOTHES_CATEGORY_LABEL,
  TrendKeywordSummary,
} from '@/feature/trend/services/trend-keyword.service';
import { formatCount, formatWon } from './format';

/** 2026.12.07 키워드 핵심 수치: 리뷰 합계 · 수집 의류 · 참여 브랜드 */
export const KeywordStats = ({ keyword }: { keyword: TrendKeywordSummary }) => (
  <dl className="tk-stats">
    <div className="tk-stats__item">
      <dt>리뷰 합계</dt>
      <dd>{formatCount(keyword.totalReviews)}</dd>
    </div>
    <div className="tk-stats__item">
      <dt>수집 의류</dt>
      <dd>{formatCount(keyword.clothesCount)}개</dd>
    </div>
    <div className="tk-stats__item">
      <dt>참여 브랜드</dt>
      <dd>{formatCount(keyword.brandCount)}개</dd>
    </div>
  </dl>
);

/** 가격대(최저 · 중간값 · 최고)와 상의/하의/신발 구성 */
export const KeywordPriceMix = ({
  keyword,
}: {
  keyword: TrendKeywordSummary;
}) => {
  const { priceBand, categoryCounts, clothesCount } = keyword;

  return (
    <div className="tk-mix">
      <div className="tk-mix__block">
        <h3 className="tk-caption">가격대</h3>
        {priceBand ? (
          <>
            <dl className="tk-price">
              <div>
                <dt>최저</dt>
                <dd>{formatWon(priceBand.min)}</dd>
              </div>
              <div>
                <dt>중간값</dt>
                <dd>{formatWon(priceBand.median)}</dd>
              </div>
              <div>
                <dt>최고</dt>
                <dd>{formatWon(priceBand.max)}</dd>
              </div>
            </dl>
            <p className="tk-note">
              가격이 표시된 의류 {formatCount(priceBand.pricedCount)}개 기준
            </p>
          </>
        ) : (
          <p className="tk-note">수집된 가격 정보가 없습니다.</p>
        )}
      </div>

      {clothesCount > 0 && (
        <div className="tk-mix__block">
          <h3 className="tk-caption">의류 구성</h3>
          <dl className="tk-composition">
            {CLOTHES_CATEGORIES.map(category => (
              <div key={category}>
                <dt>{CLOTHES_CATEGORY_LABEL[category]}</dt>
                <dd>{formatCount(categoryCounts[category])}개</dd>
                <span
                  className="tk-composition__bar"
                  style={{
                    transform: `scaleX(${categoryCounts[category] / clothesCount})`,
                  }}
                  aria-hidden
                />
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
};

/** 관련 태그: 연관 스타일 · 시즌 · 대표 브랜드 · 다른 표기 */
export const KeywordTags = ({ keyword }: { keyword: TrendKeywordSummary }) => {
  const groups = [
    {
      label: '연관 스타일',
      items: keyword.relatedStyles.map(style => style.name),
    },
    { label: '시즌', items: keyword.season },
    { label: '대표 브랜드', items: keyword.topBrands },
    {
      label: '다른 표기',
      items: keyword.aliases.filter(alias => alias !== keyword.name),
    },
  ].filter(group => group.items.length > 0);

  if (groups.length === 0) return null;

  return (
    <div className="tk-tags">
      {groups.map(group => (
        <div className="tk-tags__group" key={group.label}>
          <h3 className="tk-caption">{group.label}</h3>
          <ul className="tk-chips">
            {group.items.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};
