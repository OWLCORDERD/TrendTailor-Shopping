import Link from 'next/link';
import type { DashboardHeaderStats } from '@/feature/trend/services/dashboard.service';
import type { KpiCard } from '@/feature/trend/jobs/build-kpi.jobs';

interface AboutDashboardProps {
  headerStats: DashboardHeaderStats;
  kpiCards: KpiCard[];
}

// ISR 재생성 서버(UTC)와 관계없이 KST 기준으로 표시 (Dashboard Header와 동일한 기준)
const formatKstDate = (iso: string | null) => {
  if (!iso) return null;

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      month: 'numeric',
      day: 'numeric',
    })
      .formatToParts(new Date(iso))
      .map(part => [part.type, part.value])
  );

  return `${parts.month}월 ${parts.day}일`;
};

const formatCount = (value: number) => value.toLocaleString('ko-KR');

// 대시보드에서 확인할 수 있는 정보를 실제 집계 수치로 설명 (임의 수치 없음)
const AboutDashboard = ({ headerStats, kpiCards }: AboutDashboardProps) => {
  const updatedLabel = formatKstDate(headerStats.latestUpdatedAt);

  return (
    <section
      className="about-dashboard"
      aria-labelledby="about-dashboard-title"
    >
      <div className="about-dashboard__intro">
        <h2 id="about-dashboard-title" className="about-head__title">
          대시보드로 한눈에 담긴 트랜드 정보
        </h2>
        <p className="about-head__desc">
          지금 대시보드가 분석하고 있는 데이터입니다.
          {updatedLabel && ` 마지막 수집은 ${updatedLabel}입니다.`}
        </p>

        <dl className="about-figures">
          <div className="about-figures__item">
            <dt>분석된 키워드</dt>
            <dd>
              {formatCount(headerStats.keywordCount)}
              <span>개</span>
            </dd>
          </div>
          <div className="about-figures__item">
            <dt>수집된 의류</dt>
            <dd>
              {formatCount(headerStats.itemCount)}
              <span>벌</span>
            </dd>
          </div>
        </dl>

        <Link href="/" className="about-link">
          대시보드에서 직접 보기
        </Link>
      </div>

      <div className="about-dashboard__guide">
        <h3 className="about-dashboard__subtitle">요약 카드</h3>
        <dl className="about-kpi">
          {kpiCards.map(card => (
            <div key={card.type} className="about-kpi__row">
              <dt>{card.label}</dt>
              <dd>
                <strong>{card.title}</strong>
                <span>{card.value}</span>
              </dd>
            </div>
          ))}
        </dl>

        <h3 className="about-dashboard__subtitle">키워드 연관 그래프</h3>
        <p className="about-dashboard__graph">
          리뷰 수가 많은 키워드일수록 원이 커지고, 같은 브랜드를 많이 공유하는
          키워드끼리 선으로 이어집니다. 상위 1위부터 10위, 11위부터 20위 구간을
          바꿔 볼 수 있습니다.
        </p>
      </div>
    </section>
  );
};

export default AboutDashboard;
