import Link from 'next/link';
import type { IconType } from 'react-icons';
import { LuShirt, LuYoutube } from 'react-icons/lu';

interface ShopFeature {
  title: string;
  desc: string;
  icon: IconType;
}

// 트렌드 쇼핑 페이지(/shop)에서 볼 수 있는 콘텐츠
const shopFeatures: ShopFeature[] = [
  {
    title: '이번 주 트렌드 의류',
    desc: '월간 키워드로 수집한 의류를 키워드별로 모아 봅니다.',
    icon: LuShirt,
  },
  {
    title: '패션 유튜버 영상',
    desc: '패션 컨설턴트 유튜버의 최신 영상을 함께 봅니다.',
    icon: LuYoutube,
  },
];

const AboutShop = () => {
  return (
    <section className='about-shop' aria-labelledby='about-shop-title'>
      <div className='about-shop__head'>
        <h2 id='about-shop-title' className='about-head__title'>
          트렌드 쇼핑에서 바로 둘러보기
        </h2>
        <Link href='/shop' className='about-link'>
          쇼핑 페이지로 이동
        </Link>
      </div>

      <ul className='about-shop__list'>
        {shopFeatures.map(({ title, desc, icon: Icon }) => (
          <li key={title} className='about-shop__item'>
            <Icon className='about-shop__icon' aria-hidden='true' />
            <div>
              <h3 className='about-shop__title'>{title}</h3>
              <p className='about-shop__desc'>{desc}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default AboutShop;
