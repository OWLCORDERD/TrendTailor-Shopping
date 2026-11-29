import Link from 'next/link';
import AboutHeroVideo from './AboutHeroVideo';

// 소개 첫 화면: 헤드라인 + 한 문장 + 행동 버튼, 실제 키워드 연관 그래프 동작 영상
const AboutHero = () => {
  return (
    <section className="about-hero" aria-labelledby="about-hero-title">
      <div className="about-hero__text">
        <h1 id="about-hero-title" className="about-hero__title">
          이번 달, 가장 인기있는 패션 스타일들을 제공합니다
        </h1>
        <p className="about-hero__lede">
          매달 트렌드 패션 전문 분석가 페르소나를 통해 트렌드 키워드를 선별하고,
          키워드별 실제 인기 의류 데이터들을 수집하여 대시보드에 반영합니다.
        </p>
        <div className="about-actions">
          <Link href="/" className="about-btn about-btn--primary">
            대시보드 보기
          </Link>
          <Link href="/trendly" className="about-btn about-btn--ghost">
            Trendly 상담받기
          </Link>
        </div>
      </div>

      <figure className="about-hero__shot">
        <AboutHeroVideo />
        <figcaption>메인 대시보드의 키워드 연관 그래프 화면</figcaption>
      </figure>
    </section>
  );
};

export default AboutHero;
