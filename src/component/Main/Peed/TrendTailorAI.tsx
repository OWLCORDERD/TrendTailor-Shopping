'use client';

import Image from 'next/image';
import React, { useContext, useEffect, useRef, useState } from 'react';
import chatbotImg from '@/assets/images/chatbot-2.png';
import { chatOpen } from '@/feature/store/chatBubbleSlice';
import { useAppDispatch } from '@/feature/store/hooks';
import { TrendTailorAI as CSS } from '@/styles/Peed/TrendTailorAI';
import { DashboardContext } from '../../../../context/DashboardContext';

const TITLE = 'Trendly에게 물어보세요';
const QUESTION = '미니멀한 스타일의 바지 추천 좀 해줘';

// 한 글자씩 써지는 문장. 단어 중간에서 줄이 바뀌지 않게 단어 단위로 묶는다
const Typed = ({ text }: { text: string }) => {
  const words = text.split(' ');
  return words.map((word, wordIndex) => {
    const offset = words.slice(0, wordIndex).join(' ').length;
    return (
      <React.Fragment key={wordIndex}>
        <span className="word">
          {[...word].map((char, charIndex) => (
            <span
              key={charIndex}
              className="char"
              style={{ '--i': offset + charIndex } as React.CSSProperties}
            >
              {char}
            </span>
          ))}
        </span>{' '}
      </React.Fragment>
    );
  });
};

/**
 * 2026.12.24 AI 컨설팅 소개 (상담 대화 + 화보)
 * - 화면에 들어오면 제목·질문 입력 → 답변 작성 중 → 화보 순서로 한 번만 재생 (순서·시간은 CSS animation-delay)
 */
const TrendTailorAI = () => {
  const { consulting } = useContext(DashboardContext);
  const dispatch = useAppDispatch();
  const sectionRef = useRef<HTMLElement>(null);
  const [played, setPlayed] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setPlayed(true);
        observer.disconnect();
      },
      { rootMargin: '0px 0px -30% 0px' }
    );
    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  if (!consulting) return null;

  return (
    <CSS.Container
      ref={sectionRef}
      data-played={played}
      aria-labelledby="ai-consulting-title"
    >
      <div className="question">
        <h2 id="ai-consulting-title" aria-label={TITLE}>
          <span aria-hidden>
            <Typed text={TITLE} />
          </span>
        </h2>
        <div className="ask">
          <span className="sr-only">질문 예시: {QUESTION}</span>
          <p aria-hidden>
            <Typed text={QUESTION} />
            <span className="caret" />
          </p>
          <dl>
            <div>
              <dt>스타일</dt>
              <dd>미니멀</dd>
            </div>
            <div>
              <dt>종류</dt>
              <dd>바지</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="answer">
        <div className="avatar">
          <Image src={chatbotImg} width={44} alt="" />
        </div>
        <div className="bubble">
          <div className="typing" aria-hidden>
            <i />
            <i />
            <i />
          </div>
          <p className="message">
            {consulting.keyword
              ? `'${consulting.keyword}' 키워드로 수집한 바지에서 세 벌을 골랐어요.`
              : '수집한 바지 중에서 세 벌을 골랐어요.'}{' '}
            평소 즐겨 신는 신발을 알려 주시면 더 좁혀 드릴게요.
          </p>
          <ul>
            {consulting.items.map(item => (
              <li key={item.productId}>
                <a href={item.link} target="_blank" rel="noopener noreferrer">
                  <span className="photo">
                    <Image
                      src={item.thumbnail}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 70vw, 380px"
                    />
                  </span>
                  <strong>{item.title}</strong>
                  <span className="meta">
                    {item.price.toLocaleString('ko-KR')}원
                    {item.reviews > 0 &&
                      `, 리뷰 ${item.reviews.toLocaleString('ko-KR')}개`}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="note">실제 수집한 상품으로 만든 상담 예시입니다.</p>
        </div>
      </div>

      <button
        type="button"
        className="composer"
        onClick={() => dispatch(chatOpen())}
      >
        <span>어떤 옷을 찾고 있나요?</span>
        <b>상담 시작하기</b>
      </button>
    </CSS.Container>
  );
};

export default TrendTailorAI;
