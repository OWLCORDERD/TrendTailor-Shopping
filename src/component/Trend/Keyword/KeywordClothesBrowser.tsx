'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import {
  CLOTHES_CATEGORIES,
  CLOTHES_CATEGORY_LABEL,
  ClothesCategory,
  TrendClothesItem,
} from '@/feature/trend/services/trend-keyword.service';
import ClothesCard from './ClothesCard';
import { formatCount } from './format';

type CategoryFilter = 'all' | ClothesCategory;

interface Props {
  clothes: TrendClothesItem[];
  categoryCounts: Record<ClothesCategory, number>;
}

interface ViewProps extends Props {
  active: CategoryFilter;
  onChange: (next: CategoryFilter) => void;
}

/**
 * 2026.12.07 트렌드 키워드 상세 > 의류 목록 (상의/하의/신발 필터)
 * - 필터는 ?cat= 쿼리에 담아 공유·새로고침 시 유지
 * - 카테고리는 수집 시 상품명으로 분류한 값이라 액세서리 등은 '상의'로 분류될 수 있음
 */
const BrowserView = ({ clothes, categoryCounts, active, onChange }: ViewProps) => {
  const filters: { value: CategoryFilter; label: string; count: number }[] = [
    { value: 'all', label: '전체', count: clothes.length },
    ...CLOTHES_CATEGORIES.map(category => ({
      value: category,
      label: CLOTHES_CATEGORY_LABEL[category],
      count: categoryCounts[category],
    })),
  ];

  const visible =
    active === 'all'
      ? clothes
      : clothes.filter(item => item.category === active);

  return (
    <section className="tk-browser" aria-labelledby="tk-browser-title">
      <div className="tk-browser__head">
        <h2 id="tk-browser-title" className="tk-section-title">
          수집 의류
        </h2>
        <div className="tk-filter" role="group" aria-label="카테고리 필터">
          {filters.map(filter => (
            <button
              key={filter.value}
              type="button"
              className="tk-filter__btn"
              aria-pressed={active === filter.value}
              disabled={filter.count === 0}
              onClick={() => onChange(filter.value)}
            >
              {filter.label}
              <span className="tk-filter__count">
                {formatCount(filter.count)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className="tk-note">리뷰 수가 많은 순서로 정렬했습니다.</p>

      {visible.length > 0 ? (
        <ul className="tk-grid tk-grid--full">
          {visible.map(item => (
            <ClothesCard
              key={item.productId}
              item={item}
              sizes="(max-width: 768px) 45vw, (max-width: 1024px) 30vw, 240px"
            />
          ))}
        </ul>
      ) : (
        <p className="tk-empty">이 분류에 수집된 의류가 없습니다.</p>
      )}
    </section>
  );
};

const BrowserWithParams = (props: Props) => {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const cat = searchParams.get('cat');
  const active: CategoryFilter = CLOTHES_CATEGORIES.includes(
    cat as ClothesCategory
  )
    ? (cat as ClothesCategory)
    : 'all';

  const onChange = (next: CategoryFilter) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'all') params.delete('cat');
    else params.set('cat', next);
    const query = params.toString();
    window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
  };

  return <BrowserView {...props} active={active} onChange={onChange} />;
};

const KeywordClothesBrowser = (props: Props) => (
  <Suspense
    fallback={<BrowserView {...props} active="all" onChange={() => {}} />}
  >
    <BrowserWithParams {...props} />
  </Suspense>
);

export default KeywordClothesBrowser;
