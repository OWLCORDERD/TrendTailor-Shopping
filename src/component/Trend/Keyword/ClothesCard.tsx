import Image from 'next/image';
import {
  CLOTHES_CATEGORY_LABEL,
  TrendClothesItem,
} from '@/feature/trend/services/trend-keyword.service';
import { formatCount, formatWon } from './format';

/**
 * 2026.12.07 트렌드 키워드 의류 카드 (사이드바 미리보기 · 상세 목록 공용)
 * - 판매처(Google Shopping 경유) 외부 링크이므로 새 탭으로 열고 noopener 처리
 */
const ClothesCard = ({
  item,
  sizes,
}: {
  item: TrendClothesItem;
  sizes: string;
}) => (
  <li className="tk-card">
    <a
      className="tk-card__link"
      href={item.link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${item.title}, ${item.brand}, ${
        item.price > 0 ? formatWon(item.price) : '가격 정보 없음'
      } (새 탭에서 판매처 열기)`}
    >
      <div className="tk-card__media">
        {item.thumbnail ? (
          <Image
            src={item.thumbnail}
            alt=""
            fill
            sizes={sizes}
            className="tk-card__img"
          />
        ) : (
          <span className="tk-card__noimg">이미지 없음</span>
        )}
      </div>
      <div className="tk-card__body">
        <span className="tk-card__brand">{item.brand}</span>
        <span className="tk-card__title">{item.title}</span>
        <span className="tk-card__price">
          {item.price > 0 ? formatWon(item.price) : '가격 정보 없음'}
        </span>
        <span className="tk-card__meta">
          <span>{CLOTHES_CATEGORY_LABEL[item.category]}</span>
          {item.reviews > 0 && <span>리뷰 {formatCount(item.reviews)}</span>}
        </span>
      </div>
    </a>
  </li>
);

export default ClothesCard;
