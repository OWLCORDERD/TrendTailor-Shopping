import type { Metadata } from 'next';
import 'styles/about.scss';
import AboutSection from 'component/About/AboutSection';
import { getDashboardData } from '@/feature/trend/services/dashboard.service';

export const metadata: Metadata = {
  title: '사이트 소개',
  description:
    'TrendTailor가 트렌드 키워드를 수집하고 의류 데이터를 분석해 패션 트렌드 정보를 제공하는 방식을 소개합니다.',
};

// 2026.11.29 소개 페이지 실수치(키워드·의류 수, KPI)는 메인 대시보드와 같은 집계를 사용
// 관리자 수집 완료 시 revalidateDashboard에서 함께 갱신, 하루 단위 재생성은 안전망
export const revalidate = 86400;

export default async function About() {
  const { headerStats, kpiCards } = await getDashboardData();

  return (
    // 레이아웃(layout.tsx)이 이미 <main>을 제공하므로 중첩 main 없이 바로 렌더링
    <AboutSection headerStats={headerStats} kpiCards={kpiCards} />
  );
}
