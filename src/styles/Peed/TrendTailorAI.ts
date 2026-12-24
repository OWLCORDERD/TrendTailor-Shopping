import { styled } from 'styled-components';

const Container = styled.section`
  --navy: var(--text);
  --bubble: #17245e;
  --paper: var(--bg-elev);
  --soft: #b9c0de;

  position: relative;
  padding: 88px 0 96px;
  color: #fff;
  word-break: keep-all;
  background: var(--navy);
  /* 배경만 화면 양끝까지 (가로 스크롤 없이) */
  box-shadow: 0 0 0 100vmax var(--navy);
  clip-path: inset(0 -100vmax);

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* 사용자 말풍선: 안쪽 바느질 땀은 재단사(Tailor)에서 가져온 장식 */
  .question {
    position: relative;
    width: min(860px, 92%);
    margin-left: auto;
    padding: 52px 56px 48px;
    border-radius: 40px 40px 0 40px;
    background: var(--paper);
    color: var(--text);

    /* 말풍선 꼬리 */
    &::after {
      content: '';
      position: absolute;
      top: calc(100% - 1px);
      right: 0;
      width: 44px;
      height: 30px;
      background: inherit;
      clip-path: path('M0 0 H44 V30 C40 14 24 2 0 0 Z');
    }

    &::before {
      content: '';
      position: absolute;
      inset: 12px;
      border: 2px dashed rgba(196, 32, 63, 0.55);
      border-radius: 29px 29px 4px 29px;
      pointer-events: none;
    }

    h2 {
      font-family: var(--font-serif);
      font-size: clamp(34px, 5vw, 68px);
      font-weight: 700;
      line-height: 1.2;
      letter-spacing: -0.05em;
      text-wrap: balance;
    }

    .word {
      white-space: nowrap;
    }
  }

  .ask {
    margin-top: 28px;

    p {
      font-size: clamp(18px, 1.9vw, 24px);
      font-weight: 700;
      line-height: 1.5;
    }

    .caret {
      display: inline-block;
      width: 2px;
      height: 1.1em;
      vertical-align: -0.18em;
      background: var(--hot);
    }

    dl {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 18px 0 0;

      div {
        display: flex;
        gap: 8px;
        padding: 8px 16px;
        border-radius: 999px;
        background: #e3e8fb;
        font-size: 15px;
      }

      dt {
        color: var(--text-muted);
      }

      dd {
        margin: 0;
        font-weight: 700;
      }
    }
  }

  .answer {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr);
    gap: 20px;
    margin-top: 56px;
  }

  .avatar img {
    height: auto;
  }

  .avatar {
    display: grid;
    place-items: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: #fff;
  }

  .bubble {
    position: relative;
    max-width: 1120px;
    padding: 32px 36px 28px;
    border-radius: 6px 36px 36px 36px;
    background: var(--bubble);
  }

  .typing {
    position: absolute;
    top: 38px;
    left: 36px;
    display: flex;
    gap: 7px;
    opacity: 0;

    i {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #fff;
    }
  }

  .message {
    max-width: 36em;
    font-size: 18px;
    line-height: 1.7;
  }

  ul {
    display: grid;
    grid-template-columns: 1.3fr 1fr 1fr;
    gap: 20px;
    align-items: end;
    margin: 28px 0 0;
    padding: 0;
    list-style: none;
  }

  li a {
    display: block;
    color: inherit;
  }

  .photo {
    position: relative;
    display: block;
    aspect-ratio: 4 / 5;
    overflow: hidden;
    background: #fff;

    img {
      object-fit: cover;
      transition: transform 0.5s ease;
    }
  }

  a:hover .photo img {
    transform: scale(1.04);
  }

  li strong {
    display: -webkit-box;
    margin-top: 14px;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 1;
    font-size: 16px;
    font-weight: 700;
  }

  .meta,
  .note {
    font-size: 14px;
    color: var(--soft);
  }

  .meta {
    display: block;
    margin-top: 2px;
  }

  .note {
    margin-top: 24px;
  }

  .composer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: calc(100% - 84px);
    max-width: 1120px;
    margin: 28px 0 0 84px;
    padding: 10px 10px 10px 32px;
    border: 1.5px solid var(--soft);
    border-radius: 999px;
    background: transparent;
    color: var(--soft);
    font-size: 17px;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.2s ease;

    b {
      flex-shrink: 0;
      padding: 14px 26px;
      border-radius: 999px;
      background: var(--paper);
      color: var(--text);
      font-size: 16px;
    }

    &:hover {
      border-color: #fff;
    }
  }

  a:focus-visible,
  .composer:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 4px;
  }

  @media screen and (max-width: 768px) {
    padding: 64px 0 72px;

    .question {
      width: 100%;
      padding: 34px 30px 32px;
      border-radius: 30px 30px 0 30px;

      &::before {
        inset: 9px;
        border-radius: 22px 22px 3px 22px;
      }
    }

    .answer {
      grid-template-columns: minmax(0, 1fr);
      gap: 12px;
    }

    .avatar {
      width: 52px;
      height: 52px;
    }

    .bubble {
      padding: 24px 20px;
      border-radius: 6px 26px 26px 26px;
    }

    .typing {
      top: 32px;
      left: 20px;
    }

    .message {
      font-size: 16px;
    }

    ul {
      grid-template-columns: repeat(3, 68%);
      gap: 12px;
      margin-right: -20px;
      padding-right: 20px;
      overflow-x: auto;
      scrollbar-width: none;
      scroll-snap-type: x proximity;
    }

    li {
      scroll-snap-align: start;
    }

    .composer {
      width: 100%;
      margin-left: 0;
      padding-left: 20px;
      font-size: 15px;

      b {
        padding: 12px 18px;
        font-size: 15px;
      }
    }
  }

  /* 한 번만 재생: 제목(~1.1초) → 질문(~2.2초) → 조건 → 작성 중 → 답변 → 화보 순서 */
  @media (prefers-reduced-motion: no-preference) and (scripting: enabled) {
    .question,
    .char,
    .caret,
    .ask dl,
    .avatar,
    .bubble,
    .message,
    li,
    .note {
      opacity: 0;
    }

    .photo {
      clip-path: inset(100% 0 0 0);
    }

    &[data-played='true'] {
      .question {
        animation: ai-show 0.3s ease forwards;
      }

      .char {
        animation: ai-type 60ms linear calc(0.3s + var(--i) * 55ms) forwards;
      }

      .ask .char {
        animation-delay: calc(1.3s + var(--i) * 42ms);
      }

      .caret {
        animation: ai-blink 0.9s steps(1) 2.2s 6;
      }

      .ask dl {
        animation: ai-show 0.3s ease 2.3s forwards;
      }

      .avatar,
      .bubble {
        animation: ai-show 0.3s ease 2.6s forwards;
      }

      .typing {
        animation: ai-typing 0.9s linear 2.6s;

        i {
          animation: ai-dot 0.5s ease-in-out infinite alternate;
        }

        i:nth-child(2) {
          animation-delay: 0.15s;
        }

        i:nth-child(3) {
          animation-delay: 0.3s;
        }
      }

      .message,
      .note {
        animation: ai-show 0.4s ease 3.5s forwards;
      }

      li {
        animation: ai-show 0.3s ease calc(3.7s + var(--n, 0) * 0.18s) forwards;
      }

      .photo {
        animation: ai-reveal 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)
          calc(3.7s + var(--n, 0) * 0.18s) forwards;
      }

      li:nth-child(2) {
        --n: 1;
      }

      li:nth-child(3) {
        --n: 2;
      }
    }
  }

  @keyframes ai-show {
    to {
      opacity: 1;
    }
  }

  /* 글자가 찍히는 순간 오른쪽에 커서가 스친다 */
  @keyframes ai-type {
    from {
      opacity: 1;
      box-shadow: 0.06em 0 0 var(--hot);
    }
    to {
      opacity: 1;
      box-shadow: none;
    }
  }

  @keyframes ai-blink {
    0% {
      opacity: 1;
    }
    50% {
      opacity: 0;
    }
  }

  @keyframes ai-typing {
    0%,
    95% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }

  @keyframes ai-dot {
    to {
      transform: translateY(-5px);
    }
  }

  @keyframes ai-reveal {
    to {
      clip-path: inset(0);
    }
  }
`;

export const TrendTailorAI = { Container };
