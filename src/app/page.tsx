import React from 'react';
import '@fontsource/noto-serif-kr/700.css';
import 'styles/magazine.scss';
import TrendTailorAI from '@/component/Main/Peed/TrendTailorAI';
import KeywordMagazine from '@/component/Dashboard/structure/KeywordMagazine';
import { getDashboardData } from '@/feature/trend/services/dashboard.service';
import { DashboardProvider } from '../../context/DashboardContext';
import TrendKpiStats from '@/component/Dashboard/structure/TrendKpiStats';
import DashboardHeader from '@/component/Dashboard/structure/Header';

// 2026.11.01 대시보드 데이터는 관리자 수집 완료 시 revalidateDashboard(Server Action)로 즉시 갱신
// 갱신 누락 및 '이번달' KPI 월 전환 대비 안전망으로 하루 단위 재생성
export const revalidate = 86400;

const page = async () => {
  const dashboardData = await getDashboardData();

  return (
    <DashboardProvider value={dashboardData}>
      {/* 매거진 테마 색상 변수는 이 래퍼 안에서만 적용 (magazine.scss) */}
      <div className="magazine-home">
        {/* 2026.10.05 본문 헤더 & KPI 통계 그래프 영역
        서버 컴포넌트 props 구조 아닌 독립적인 클라이언트 사이드 컴포넌트로 분리 */}
        <DashboardHeader />

        <TrendKpiStats />

        {/* 키워드 연관 관계 (스크롤로 넘기는 매거진) */}
        <KeywordMagazine />

        <TrendTailorAI />
      </div>
    </DashboardProvider>
  );
};

export default page;
