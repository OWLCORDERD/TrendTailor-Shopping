'use client';

import Image from 'next/image';
import { FaUserAlt } from 'react-icons/fa';
import { Trendly as CSS } from '@/styles';
import { questionIcon } from '@/component/svgData';
import chatbotImg from '@/assets/images/chatbot.png';

// 2026.11.30 소개 페이지용 Trendly 컨설팅 채팅 샘플
// - trendlyAI/mode/Chat/Chat.tsx · bubble/Trendly.tsx · bubble/User.tsx와 같은 styled-components 마크업 재사용
// - 실제 말풍선 컴포넌트는 Redux 상담 상태를 변경(dispatch)하므로 가져오지 않고, 정적 샘플로 구성
// - 문구와 선택지는 chatBubbleSlice의 실제 설문 문항을 그대로 사용 (회원 이름만 '회원님'으로 대체)

interface SampleOption {
  label: string;
  selected?: boolean;
}

interface SampleQuestion {
  title: string;
  options: SampleOption[];
}

type SampleMessage =
  | { role: 'user'; content: string }
  | { role: 'chatbot'; type: 'chat'; content: string }
  | { role: 'chatbot'; type: 'question'; content: SampleQuestion };

const sampleMessages: SampleMessage[] = [
  {
    role: 'user',
    content: '내가 찾는 조건에 맞는 의류를 컨설팅 받고싶어',
  },
  {
    role: 'chatbot',
    type: 'chat',
    content:
      '안녕하세요, 회원님! 지금부터 회원님이 찾으시는 의류 컨설팅을 도와드릴 Trendly 챗봇이에요! 우선 간단한 설문조사를 시작할게요.',
  },
  {
    role: 'chatbot',
    type: 'question',
    content: {
      title: '01. 어떤 아이템을 찾고 계신가요?',
      options: [
        { label: '상의' },
        { label: '하의', selected: true },
        { label: '신발/잡화' },
      ],
    },
  },
];

const TrendlyChatSample = () => {
  return (
    <CSS.ConsultantMode className="trendly-sample">
      <div className="chat-area">
        {sampleMessages.map((message, index) => {
          if (message.role === 'user') {
            return (
              <CSS.UserBubble key={index}>
                <CSS.UserProfile className="sample-user-profile">
                  <FaUserAlt aria-hidden="true" color="#000" />
                </CSS.UserProfile>
                <CSS.UserMessage className="sample-user-msg">
                  {message.content}
                </CSS.UserMessage>
              </CSS.UserBubble>
            );
          }

          if (message.type === 'chat') {
            return (
              <CSS.ChatBotBubble key={index}>
                <CSS.BubbleWrap>
                  <CSS.ChatBotIcon className="sample-bot-icon">
                    <Image src={chatbotImg} alt="" />
                  </CSS.ChatBotIcon>
                  <CSS.ChatBotMessage className="sample-bot-msg">
                    {message.content}
                  </CSS.ChatBotMessage>
                </CSS.BubbleWrap>
              </CSS.ChatBotBubble>
            );
          }

          return (
            <CSS.ChatBotQuestion key={index}>
              <CSS.QuestionTitle className="sample-question-title">
                <span className="question-icon" aria-hidden="true">
                  {questionIcon.icon()}
                </span>
                {message.content.title}
              </CSS.QuestionTitle>
              {/* 샘플이므로 실제 버튼(button)이 아닌 표시용 요소로 렌더링 */}
              <CSS.QuestionOptions className="sample-options">
                {message.content.options.map(option => (
                  <CSS.QuestionOption
                    as="span"
                    className="sample-option"
                    key={option.label}
                    $select={option.selected}
                  >
                    {option.label}
                  </CSS.QuestionOption>
                ))}
              </CSS.QuestionOptions>
            </CSS.ChatBotQuestion>
          );
        })}
      </div>
    </CSS.ConsultantMode>
  );
};

export default TrendlyChatSample;
