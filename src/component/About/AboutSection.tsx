import type { DashboardHeaderStats } from '@/feature/trend/services/dashboard.service';
import type { KpiCard } from '@/feature/trend/jobs/build-kpi.jobs';
import AboutHero from './AboutHero';
import AboutPipeline from './AboutPipeline';
import AboutDashboard from './AboutDashboard';
import AboutTrendly from './AboutTrendly';
import AboutShop from './AboutShop';

interface AboutSectionProps {
  headerStats: DashboardHeaderStats;
  kpiCards: KpiCard[];
}

// 2026.11.29 레거시 의류 쇼핑몰 소개 > 현재 TrendTailor 플랫폼 소개 랜딩으로 전면 재작성
// 문단(섹션)별 컴포넌트 구성: 소개 → 월별 수집 흐름 → 대시보드 → Trendly → 쇼핑 → 마무리
const AboutSection = ({ headerStats, kpiCards }: AboutSectionProps) => {
  return (
    <div className="about">
      <AboutHero />
      <AboutPipeline />
      <AboutDashboard headerStats={headerStats} kpiCards={kpiCards} />
      <AboutTrendly />
      <AboutShop />
    </div>
  );
};

export default AboutSection;
