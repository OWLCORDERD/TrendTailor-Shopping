import { styled } from 'styled-components';

const Container = styled.section`
  --header: 101px;

  padding: 72px 0 80px;
  word-break: keep-all;

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .intro {
    h2 {
      font-family: var(--font-serif);
      font-size: clamp(36px, 4.4vw, 60px);
      font-weight: 700;
      line-height: 1.2;
      letter-spacing: -0.04em;
      color: var(--text);
    }

    p {
      max-width: 34em;
      margin-top: 16px;
      font-size: 16px;
      line-height: 1.7;
      color: var(--text-muted);
    }
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px 28px;
    margin-top: 24px;

    a {
      font-size: 15px;
      font-weight: 700;
      color: var(--accent);
      text-decoration: underline;
      text-underline-offset: 4px;
    }
  }

  .tiers {
    display: inline-flex;
    border: 1.5px solid var(--text);

    button {
      min-width: 128px;
      height: 48px;
      padding: 0 20px;
      border: 0;
      background: transparent;
      color: var(--text);
      font-size: 16px;
      font-weight: 700;
      cursor: pointer;

      &[aria-pressed='true'] {
        background: var(--text);
        color: #fff;
      }

      &[aria-pressed='false']:hover {
        background: var(--accent-soft);
      }
    }
  }

  button:focus-visible,
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  /* 한 장 넘기는 데 화면 높이의 60%만큼 스크롤 */
  .track {
    --stage-height: max(520px, calc(100svh - var(--header)));
    height: calc(var(--stage-height) + var(--turns) * 60svh);
    margin-top: 24px;
  }

  .stage {
    position: sticky;
    top: var(--header);
    display: flex;
    flex-direction: column;
    gap: 20px;
    height: var(--stage-height);
    padding: 28px 0 20px;
    /* 오른쪽에 고정된 퀵메뉴 자리 */
    padding-right: 156px;
  }

  .book {
    position: relative;
    flex: 1;
    min-height: 0;

    /* 넘긴 만큼 왼쪽 책배가 두꺼워지고 오른쪽은 얇아진다 */
    &::before,
    &::after {
      content: '';
      position: absolute;
      top: 5px;
      bottom: -5px;
      background: repeating-linear-gradient(
        90deg,
        #fff 0 1px,
        #cfc8b8 1px 3px
      );
    }

    &::before {
      right: 100%;
      width: calc(2px + var(--read, 0) * 12px);
    }

    &::after {
      left: 100%;
      width: calc(14px - var(--read, 0) * 12px);
    }
  }

  .photo,
  .text {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 50%;
    overflow: hidden;
    backface-visibility: hidden;

    /* 책등 쪽 그늘 + 넘기는 동안 지는 그늘 */
    &::after {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
  }

  .photo {
    left: 0;
    z-index: var(--left-order);
    visibility: var(--left-visible);
    transform-origin: right center;
    transform: perspective(2600px) rotateY(calc((1 - var(--land)) * 90deg));
    background: var(--tone);
    color: var(--on-tone);

    &::after {
      background:
        linear-gradient(270deg, rgba(10, 20, 64, 0.28), transparent 9%),
        rgba(10, 20, 64, calc((1 - var(--land)) * 0.45));
    }

    &[data-tone='red'] {
      --tone: #c4203f;
      --on-tone: #fff;
    }

    &[data-tone='sky'] {
      --tone: #c3cff3;
      --on-tone: #0a1440;
    }

    &[data-tone='cobalt'] {
      --tone: #2f4be0;
      --on-tone: #fff;
    }

    &[data-tone='sand'] {
      --tone: #dccfae;
      --on-tone: #0a1440;
    }

    &[data-tone='blush'] {
      --tone: #efc4c4;
      --on-tone: #0a1440;
    }
  }

  .rank {
    position: absolute;
    top: 20px;
    left: 32px;
    font-family: var(--font-serif);
    font-size: clamp(120px, 27svh, 280px);
    font-weight: 700;
    line-height: 0.95;
    letter-spacing: -0.06em;

    /* 두 자리 숫자는 옷에 가리지 않게 줄인다 */
    &[data-wide='true'] {
      font-size: clamp(88px, 17svh, 170px);
    }
  }

  .lead {
    position: absolute;
    right: 7%;
    bottom: 84px;
    width: 74%;
    height: calc(100% - 150px);
    object-fit: contain;
    object-position: center bottom;
    filter: drop-shadow(0 22px 22px rgba(10, 20, 64, 0.35));
    /* 장이 내려앉은 뒤 옷이 지면에서 일어선다 */
    transform-origin: center bottom;
    transform: translateY(calc((1 - var(--rise)) * 7%))
      scale(calc(0.9 + var(--rise) * 0.1))
      rotate(calc((1 - var(--rise)) * -4deg));

    &[data-clean='false'] {
      width: auto;
      max-width: 74%;
      border: 10px solid #fff;
    }
  }

  .credit {
    position: absolute;
    left: 32px;
    right: 40px;
    bottom: 26px;
    display: flex;
    justify-content: space-between;
    gap: 20px;
    font-size: 14px;
    font-weight: 700;
    color: inherit;
    white-space: nowrap;

    span {
      overflow: hidden;
      font-weight: 400;
      text-overflow: ellipsis;
    }

    &:hover {
      text-decoration: underline;
      text-underline-offset: 4px;
    }
  }

  .text {
    left: 50%;
    z-index: var(--right-order);
    display: flex;
    flex-direction: column;
    gap: clamp(16px, 3.4svh, 36px);
    visibility: var(--right-visible);
    transform-origin: left center;
    transform: perspective(2600px) rotateY(calc(var(--lift) * -90deg));
    padding: clamp(24px, 5svh, 56px) 44px 32px 56px;
    background: #fdfbf6;
    color: var(--text);

    &::after {
      background:
        linear-gradient(90deg, rgba(10, 20, 64, 0.16), transparent 9%),
        rgba(10, 20, 64, calc(var(--lift) * 0.3));
    }

    h3 {
      font-family: var(--font-serif);
      font-size: clamp(40px, 5.2vw, 76px);
      font-weight: 700;
      line-height: 1.12;
      letter-spacing: -0.05em;
    }
  }

  .story {
    max-width: 24em;
    font-size: 17px;
    line-height: 1.75;
  }

  .related {
    h4 {
      margin-bottom: 8px;
      font-size: 14px;
      font-weight: 700;
    }

    button {
      display: grid;
      grid-template-columns: 8em 1fr 3em;
      align-items: center;
      gap: 12px;
      width: 100%;
      min-height: 34px;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font-size: 15px;
      text-align: left;
      cursor: pointer;

      &:hover b {
        color: var(--accent);
      }
    }

    i {
      height: 6px;
      background: var(--accent);
    }

    li:first-child i {
      background: var(--hot);
    }

    span {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
  }

  .extras {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    flex: 1;
    min-height: 0;
    align-items: end;

    li,
    a {
      display: block;
      height: 100%;
      min-height: 0;
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: left bottom;
      mix-blend-mode: multiply;
    }
  }

  nav {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 6px;

    button {
      min-width: 0;
      min-height: 44px;
      padding: 8px 0 0;
      border: 0;
      border-top: 3px solid var(--border);
      background: none;
      color: var(--text-muted);
      font-size: 13px;
      text-align: left;
      cursor: pointer;

      b {
        margin-right: 5px;
        font-family: var(--font-serif);
        font-size: 16px;
      }

      span {
        white-space: nowrap;
      }

      &:hover {
        color: var(--text);
      }

      &[aria-current='true'] {
        border-color: var(--hot);
        color: var(--text);
        font-weight: 700;
      }
    }

    @media screen and (max-width: 1320px) {
      span {
        display: none;
      }
    }
  }

  /* 낮은 화면에서는 보조 사진이 알아볼 수 없게 작아져 뺀다 */
  @media screen and (max-height: 700px) {
    .extras {
      display: none;
    }
  }

  /* 좁은 화면: 한 키워드가 한 장. 사진 위, 글 아래로 놓고 장 전체를 넘긴다 */
  @media screen and (max-width: 900px) {
    .stage {
      gap: 12px;
      padding: 16px 0 12px;
    }

    .spread {
      position: absolute;
      inset: 0;
      z-index: var(--right-order);
      display: flex;
      flex-direction: column;
      visibility: var(--page-visible);
      transform-origin: left center;
      transform: perspective(1400px) rotateY(calc(var(--turn) * -100deg));
      backface-visibility: hidden;
    }

    .book::before {
      display: none;
    }

    .photo,
    .text {
      position: relative;
      left: 0;
      width: 100%;
      transform: none;
      visibility: inherit;
    }

    .photo {
      flex: 1;
      min-height: 0;

      &::after {
        background: rgba(10, 20, 64, calc(var(--turn) * 0.4));
      }
    }

    .text {
      flex: none;
      gap: 14px;
      padding: 20px 22px;

      &::after {
        background: rgba(10, 20, 64, calc(var(--turn) * 0.3));
      }

      h3 {
        font-size: 36px;
      }
    }

    .rank {
      top: 12px;
      left: 18px;
      font-size: 104px;

      &[data-wide='true'] {
        font-size: 72px;
      }
    }

    .lead {
      right: 5%;
      bottom: 46px;
      width: 72%;
      height: calc(100% - 66px);
      transform: none;
    }

    .credit {
      left: 18px;
      right: 18px;
      bottom: 14px;
      font-size: 13px;
    }

    .story {
      font-size: 15px;
      line-height: 1.6;
    }

    .extras {
      display: none;
    }
  }

  /* 작은 휴대폰: 사진 자리를 남기려고 글을 줄인다 */
  @media screen and (max-width: 900px) and (max-height: 700px) {
    .text {
      gap: 10px;
      padding: 14px 22px;

      h3 {
        font-size: 28px;
      }
    }

    .related li:nth-child(3) {
      display: none;
    }
  }

  @media screen and (min-width: 769px) and (max-width: 900px) {
    .stage {
      padding-right: 156px;
    }
  }

  @media screen and (max-width: 768px) {
    --header: 117px;
  }
`;

export const KeywordMagazine = { Container };
