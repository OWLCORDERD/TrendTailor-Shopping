import Link from 'next/link';
import TrendlyChatSample from './TrendlyChatSample';

// Trendly AI 맞춤 컨설팅 흐름 소개 (채팅 모드는 개발 중이므로 소개하지 않음)
const consultingSteps = [
  '챗봇 안내에 따라 원하는 스타일 설문에 답합니다.',
  '수집된 트렌드 의류 중 답변에 맞는 상품만 먼저 추립니다.',
  'AI가 상품마다 추천 이유와 코디 포인트를 설명합니다.',
];

const AboutTrendly = () => {
  return (
    <section className="about-trendly" aria-labelledby="about-trendly-title">
      <div className="about-trendly__text">
        <h2 id="about-trendly-title" className="about-head__title">
          Trendly에게 내 스타일을 물어보세요
        </h2>
        <p className="about-head__desc">
          Trendly는 이번 달 트렌드 데이터를 바탕으로 옷을 골라 주는 AI 패션
          컨설턴트입니다.
        </p>

        <ol className="about-trendly__steps">
          {consultingSteps.map((step, index) => (
            <li key={step}>
              <span className="about-trendly__num" aria-hidden="true">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>

        <p className="about-note">
          맞춤 컨설팅은 로그인 후 이용할 수 있습니다.
        </p>

        <div className="about-actions">
          <Link href="/trendly" className="about-btn about-btn--primary">
            Trendly 시작하기
          </Link>
        </div>
      </div>
      <figure className="about-trendly__shot">
        <TrendlyChatSample />
        <figcaption>Trendly 맞춤 컨설팅 설문 화면 예시</figcaption>
      </figure>
    </section>
  );
};

export default AboutTrendly;
