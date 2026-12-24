'use client';

import React, { useContext, useMemo } from 'react';
import Image from 'next/image';
import { Dashboard as CSS } from '@/styles';
import dayjs from 'dayjs';
import { RANKING_CRITERIA } from '@/feature/trend/jobs/keyword-ranking';
import { DashboardContext } from '../../../../context/DashboardContext';

const DashboardHeader = () => {
  const newDate = dayjs().locale('ko').toDate();
  // 2026.11.01 브라우저 Firestore 직접 조회 > 서버(ISR) 집계 헤더 통계 컨텍스트로 변경
  const {
    cover,
    graphTiers,
    headerStats: { keywordCount, itemCount, latestUpdatedAt },
  } = useContext(DashboardContext);
  // ISR 재생성 서버(UTC)와 브라우저 시간대가 달라 하이드레이션 불일치가 나지 않도록 KST 고정 포맷
  const lastUpdatedLabel = useMemo(() => {
    if (!latestUpdatedAt) return '-';

    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('ko-KR', {
        timeZone: 'Asia/Seoul',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(new Date(latestUpdatedAt))
        .map(part => [part.type, part.value])
    );

    return `${parts.month}월 ${parts.day}일 ${parts.hour}:${parts.minute}`;
  }, [latestUpdatedAt]);
  const [topKeyword, ...restKeywords] = graphTiers['top1-10']?.nodes ?? [];

  const currentDate = useMemo(() => {
    return dayjs(newDate).format('YYYY년 MM월');
  }, [newDate]);

  const dashboardTitle = useMemo(() => {
    const monthlySeasonCollection: Record<string, string> = {
      '01': '겨울',
      '02': '겨울',
      '03': '봄',
      '04': '봄',
      '05': '봄',
      '06': '여름',
      '07': '여름',
      '08': '여름',
      '09': '가을',
      '10': '가을',
      '11': '겨울',
      '12': '겨울',
    };

    const currentMonth = (newDate.getMonth() + 1).toString().padStart(2, '0');
    const season = monthlySeasonCollection[currentMonth];

    if (!season)
      return { __html: '올해 사람들이 가장 <strong>주목한 스타일</strong>' };

    return {
      __html: `올해 ${season}, 사람들이 가장 <strong>주목한 스타일</strong>`,
    };
  }, [newDate]);

  return (
    <CSS.Cover>
      <div className="cover__masthead">
        <span className="cover__issue">{currentDate}호</span>
        <span className="cover__source">
          최근 갱신 {lastUpdatedLabel}, 의류{' '}
          {itemCount.toLocaleString('ko-KR')}개, 키워드{' '}
          {keywordCount.toLocaleString('ko-KR')}개 집계
        </span>
      </div>

      <div className="cover__body">
        <div>
          {topKeyword && (
            <>
              <p className="cover__kicker">이달의 1위</p>
              <p className="cover__keyword">{topKeyword.name}</p>
            </>
          )}
          <h1
            className="cover__title"
            dangerouslySetInnerHTML={dashboardTitle}
          ></h1>

          {restKeywords.length > 0 && (
            <>
              <ol className="cover__ranking" start={2}>
                {restKeywords.slice(0, 4).map(keyword => (
                  <li key={keyword.id}>
                    <span className="cover__rank">{keyword.rank}</span>
                    <span>{keyword.name}</span>
                    <span
                      className="cover__bar"
                      aria-hidden
                      style={{
                        width: `${(keyword.totalReviews / (topKeyword.totalReviews || 1)) * 100}%`,
                      }}
                    />
                    <span className="cover__reviews">
                      리뷰 {keyword.totalReviews.toLocaleString('ko-KR')}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="cover__criteria">
                {RANKING_CRITERIA[0]} 막대 길이는 1위 대비 비율입니다.
              </p>
            </>
          )}
        </div>

        {cover && (
          <figure>
            <div className="cover__photo">
              <Image
                src={cover.thumbnail}
                alt={cover.title}
                fill
                priority
                sizes="(max-width: 1040px) 100vw, 380px"
              />
            </div>
            <figcaption className="cover__caption">
              {topKeyword.name}에서 리뷰가 가장 많은 상품.{' '}
              <a href={cover.link} target="_blank" rel="noopener noreferrer">
                {cover.brand}, {cover.title}
              </a>
            </figcaption>
          </figure>
        )}
      </div>
    </CSS.Cover>
  );
};

export default DashboardHeader;
