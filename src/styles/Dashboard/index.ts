import { StyledInstance, StyledObject, styled } from 'styled-components';

const Dashboard: any = {};

Dashboard.Cover = styled.section`
  margin-bottom: 48px;
  color: var(--text);
  word-break: keep-all;

  .cover__masthead {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 24px;
    padding-bottom: 12px;
    border-bottom: 2px solid var(--text);
    font-size: 14px;
    font-variant-numeric: tabular-nums;
  }

  .cover__issue {
    font-weight: 700;
  }

  .cover__source {
    color: var(--text-muted);
  }

  .cover__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 380px;
    gap: 64px;
    align-items: start;
    padding-top: 40px;
  }

  .cover__kicker {
    font-size: 16px;
    font-weight: 700;
    color: var(--hot);
  }

  .cover__keyword {
    margin: 4px 0 16px -0.04em;
    font-family: var(--font-serif);
    font-size: clamp(56px, 11vw, 152px);
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.06em;
  }

  .cover__title {
    font-size: 22px;
    font-weight: 400;
    line-height: 1.5;

    strong {
      font-weight: 700;
    }
  }

  .cover__ranking {
    margin-top: 40px;
    border-top: 1px solid var(--text);

    li {
      display: grid;
      grid-template-columns: 40px minmax(96px, 160px) minmax(0, 1fr) 96px;
      gap: 16px;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid var(--border);
    }
  }

  .cover__rank {
    font-family: var(--font-serif);
    font-size: 24px;
    font-weight: 700;
    line-height: 1;
  }

  .cover__bar {
    height: 6px;
    background: var(--accent);
  }

  .cover__reviews {
    font-size: 14px;
    text-align: right;
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
  }

  .cover__criteria {
    margin-top: 12px;
    font-size: 13px;
    line-height: 1.6;
    color: var(--text-muted);
  }

  .cover__photo {
    position: relative;
    aspect-ratio: 1;
    background: #fff;

    img {
      object-fit: contain;
    }
  }

  .cover__caption {
    margin-top: 12px;
    font-size: 13px;
    line-height: 1.6;
    color: var(--text-muted);

    a {
      color: var(--text);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }

  @media screen and (max-width: 1040px) {
    .cover__body {
      grid-template-columns: minmax(0, 1fr);
      gap: 32px;
      padding-top: 24px;
    }
  }

  @media screen and (max-width: 768px) {
    .cover__title {
      font-size: 18px;
    }

    .cover__ranking li {
      grid-template-columns: 28px minmax(0, 1fr) 72px;
      gap: 8px 12px;
    }

    .cover__bar {
      grid-column: 2 / -1;
      grid-row: 2;
    }
  }
`;

Dashboard.KPIGraph = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  background: var(--border);
  border: solid var(--text);
  border-width: 1px 0;
  margin-bottom: 48px;
  min-height: 120px;
`;

Dashboard.KPIGraphItem = styled.div`
  background: var(--bg-elev);
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: ease-in-out 0.2s;
  min-height: 120px;

  &:hover {
    background: var(--bg-card);
  }

  .kpi {
    &__label {
      font-size: 13px;
      color: var(--text-muted);
      font-weight: 600;
    }

    &__value {
      font-family: var(--font-serif);
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.02em;
      font-variant-numeric: tabular-nums;
      color: var(--text);

      &.is-loaded {
        animation: kpi-rise 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both;
      }
    }

    &__delta {
      font-size: 12px;
      color: var(--text-muted);

      &.up {
        color: var(--accent);
      }

      &.down {
        color: var(--hot);
      }
    }
  }

  &:nth-child(2) .kpi__value.is-loaded {
    animation-delay: 0.08s;
  }

  &:nth-child(3) .kpi__value.is-loaded {
    animation-delay: 0.16s;
  }

  @keyframes kpi-rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .kpi__value.is-loaded {
      animation: none;
    }
  }

  @media screen and (max-width: 750px) {
    .kpi {
      &__value {
        font-size: 18px;
      }
    }
  }
`;

Dashboard.Hero = styled.section`
  position: relative;
  border: solid var(--text);
  border-width: 1px 0;
  margin-bottom: 32px;

  .hero-inner {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: auto 1fr;
    overflow: hidden;
    min-height: 680px;

    @media screen and (max-width: 1040px) {
      display: flex;
      flex-direction: column;
    }

    .hero-left {
      grid-column: 1;
      grid-row: 1;
      padding: 32px 32px 32px 0;
      display: flex;
      flex-direction: column;
      gap: 24px;

      .hero-title {
        color: var(--text);
        max-width: 80%;
        word-break: keep-all;
        font-family: var(--font-serif);
        font-weight: 700;
        letter-spacing: -0.03em;
        font-size: 36px;
      }

      .description {
        max-width: 80%;
        word-break: keep-all;
        color: var(--text-muted);
        font-size: $font-size-base;
        line-height: 1.6;
      }

      .hero-button {
        display: flex;
        justify-content: space-between;
        align-items: center;
        line-height: 100%;
        max-width: 350px;
        padding: 15px 12px;
        font-size: 13px;
        color: #fff;
        background: var(--accent);
        transition: ease-in-out 0.2s;

        &:hover {
          background: var(--accent-hover);
        }
      }
    }

    /* 그래프 포커스 키워드 인사이트 패널 (KeywordForceGraph 내부에서 렌더) */
    .keyword-insight {
      grid-column: 1;
      grid-row: 2;
      align-self: end;
      display: flex;
      flex-direction: column;
      gap: 20px;
      /* 높이 고정: 포커스 키워드마다 칩 개수가 달라 패널 높이가 바뀌면
         같은 grid 행을 공유하는 그래프 영역까지 리사이즈되어, 노드 가장자리 호버 시
         노드가 움직이며 enter/leave가 반복되던 문제 방지 (실측 최대 469px) */
      height: 480px;
      overflow: hidden;
      margin: 0 32px 32px 0;
      padding: 24px 0 0;
      border-top: 1px solid var(--border);
      word-break: keep-all;

      &__head {
        display: flex;
        align-items: baseline;
        gap: 16px;
      }

      &__rank {
        font-family: var(--font-serif);
        font-size: 64px;
        font-weight: 700;
        line-height: 1;
        letter-spacing: -0.04em;
        font-variant-numeric: tabular-nums;
        transition: color 0.25s ease;

        small {
          margin-left: 2px;
          font-size: 18px;
          font-weight: 700;
        }
      }

      &__name {
        font-size: 28px;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--text);
      }

      &__stats {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1px;
        margin: 0;
        background: var(--border);

        & > div {
          padding: 12px 16px;
          background: var(--bg-card);
        }

        dt {
          font-size: 12px;
          color: var(--text-muted);
        }

        dd {
          margin: 4px 0 0;
          font-size: 20px;
          font-weight: 700;
          color: var(--text);
          font-variant-numeric: tabular-nums;
        }
      }

      &__group {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      /* 연관 키워드 칩이 많을 때는 패널 높이 대신 칩 영역 내부 스크롤로 흡수 */
      &__group:last-of-type .keyword-insight__chips {
        max-height: 76px;
        overflow-y: auto;
      }

      &__caption,
      &__hint,
      &__empty {
        font-size: 13px;
        color: var(--text-muted);
        line-height: 1.6;
      }

      &__hint {
        font-size: 12px;
        color: var(--text-dim);
      }

      &__chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin: 0;
        padding: 0;
        list-style: none;

        & > li {
          padding: 6px 12px;
          font-size: 13px;
          color: var(--text);
          background: var(--accent-soft);
        }

        & > li:has(button) {
          padding: 0;
          background: none;
        }

        button {
          padding: 6px 12px;
          border: 1px solid var(--border);
          background: transparent;
          color: var(--text);
          font-size: 13px;
          cursor: pointer;
          transition:
            border-color 0.2s ease,
            background 0.2s ease;

          &:hover,
          &:focus-visible {
            border-color: var(--cool);
            background: var(--accent-soft);
          }

          &:focus-visible {
            outline: 2px solid var(--cool);
            outline-offset: 2px;
          }
        }
      }

      @media screen and (max-width: 1040px) {
        order: 1;
        /* 세로 배치에서는 그래프 아래에 위치해 그래프 크기에 영향이 없으므로 자동 높이 */
        height: auto;
        margin: 0;
        padding-bottom: 32px;
      }
    }

    .keyword-force-graph {
      grid-column: 2;
      grid-row: 1 / span 2;
      position: relative;
      min-height: 620px;

      .node-group:focus {
        outline: none;
      }
      display: flex;
      flex-direction: column;
      align-items: stretch;
      justify-content: center;
      border-left: 1px solid var(--border);

      &__toolbar {
        position: absolute;
        bottom: 0;
        left: 0;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        padding: 12px 16px;
        border-top: 1px solid var(--border);
        background: var(--bg-elev);

        /* 좁은 화면에서는 줄바꿈으로 높아져 노드를 가리므로 그래프 위로 분리 */
        @media screen and (max-width: 1040px) {
          position: static;
        }
      }

      &__toolbar-title {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 700;
        color: var(--text);
      }

      &__toolbar-meta {
        font-size: 12px;
        color: var(--text-muted);
        white-space: nowrap;
      }

      &__filter {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      &__filter-label {
        font-size: 12px;
        color: var(--text-muted);
      }

      &__filter-select {
        min-width: 132px;
        padding: 8px 12px;
        border: 1px solid var(--border);
        background: var(--bg-card);
        color: var(--text);
        font-size: 13px;
        cursor: pointer;

        &:focus {
          outline: 2px solid var(--accent-soft);
          border-color: var(--accent);
        }
      }

      .no-data {
        width: fit-content;
        display: flex;
        gap: 20px;
        align-items: center;
        justify-content: center;

        & > p {
          font-size: 18px;
          color: #fff;
          font-weight: bold;
        }
      }

      &__container {
        width: 100%;
        height: 100%;

        @media screen and (max-width: 1040px) {
          /* min-height로는 svg의 height 100%가 계산되지 않아 그래프가 150px로 눌림 */
          height: 560px;
        }
      }

      .sample-block {
        position: absolute;
        left: 50%;
        bottom: 32px;
        transform: translateX(-50%);
        width: calc(100% - 32px);
        overflow: hidden;
        border-radius: 12px;
        background: #111318;
        border: 1px solid rgba(255, 255, 255, 0.08);

        &__content {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin: 12px;
        }

        &__caption {
          padding: 12px 16px;
          font-size: 13px;
          color: var(--text-muted);
          background: rgba(255, 255, 255, 0.04);
          line-height: 1.6;
          word-break: keep-all;

          & > strong {
            display: block;
            margin-top: 4px;
            color: var(--hot);

            &::before {
              content: '🚨';
              margin-right: 8px;
              color: var(--hot);
            }
          }
        }

        &__button {
          padding: 8px 12px;
          font-size: 13px;
          color: #fff;
          background: var(--accent);
          border: none;
          border-radius: 10px;
          cursor: pointer;
          transition: ease-in-out 0.2s;
          &:hover {
            background: var(--accent-hover);
          }
        }

        &__toolbar,
        &__tabs {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          overflow-x: auto;
        }

        &__method {
          display: inline-flex;
          align-items: center;
          font-size: 13px;
          font-weight: 700;
          color: #9ae6b4;
          text-transform: uppercase;

          &::before {
            content: '</>';
            margin-right: 8px;
            color: #7dd3fc;
          }
        }

        &__code {
          margin: 0;
          padding: 20px;
          overflow-x: auto;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 13px;
          line-height: 1.7;
          color: #e5e7eb;
          white-space: pre-wrap;
          word-break: break-all;
        }

        .token-keyword {
          color: #7dd3fc;
        }

        .token-string {
          color: #bef264;
        }

        .token-url {
          color: #e5e7eb;
        }
      }
    }
  }
`;

Dashboard.Section = styled.section`
  position: relative;
  background: var(--bg-elev);
  border: 1px solid var(--border);
  border-radius: var(--r-xl);
  overflow: hidden;
  margin: 32px 0;

  &:has(.banner) {
    background: transparent;
    border: none;
  }

  .section-inner {
    .banner {
      display: flex;
      flex-direction: column;
      gap: 24px;

      .banner-index {
        margin-bottom: 24px;

        &__title {
          color: #fff;
          max-width: 80%;
          word-break: keep-all;
          font-weight: 700;
          letter-spacing: -0.03em;
          font-size: 28px;

          & > h2 {
            margin: 0;

            strong {
              color: var(--accent);
            }
          }
        }

        &__desc {
          margin-top: 20px;
          max-width: 60%;
          word-break: keep-all;
          color: var(--text);
          font-size: 16px;
          line-height: 1.6;
        }

        @media screen and (max-width: 1250px) {
          &__title {
            font-size: 20px;
          }

          &__desc {
            max-width: 100%;
            font-size: 13px;
          }
        }
      }

      &-link {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
      }
    }

    .serpapi-sample {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 16px;

      &__block {
        overflow: hidden;
        border-radius: 12px;
        background: #111318;
        border: 1px solid rgba(255, 255, 255, 0.08);
      }

      &__content {
        display: flex;
        flex-direction: column;
        gap: 16px;
        margin: 12px;
      }

      &__caption {
        padding: 12px 16px;
        font-size: 13px;
        color: var(--text-muted);
        background: rgba(255, 255, 255, 0.04);
        line-height: 1.6;
        word-break: keep-all;

        & > strong {
          display: block;
          margin-top: 4px;
          color: var(--hot);

          &::before {
            content: '🚨';
            margin-right: 8px;
            color: var(--hot);
          }
        }
      }

      &__button {
        padding: 8px 12px;
        font-size: 13px;
        color: #fff;
        background: var(--accent);
        border: none;
        border-radius: 10px;
        cursor: pointer;
        transition: ease-in-out 0.2s;
        &:hover {
          background: var(--accent-hover);
        }
      }

      &__toolbar,
      &__tabs {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 16px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        overflow-x: auto;
      }

      &__method {
        display: inline-flex;
        align-items: center;
        font-size: 13px;
        font-weight: 700;
        color: #9ae6b4;
        text-transform: uppercase;

        &::before {
          content: '</>';
          margin-right: 8px;
          color: #7dd3fc;
        }
      }

      &__tab {
        flex-shrink: 0;
        padding: 6px 10px;
        border-radius: 999px;
        font-size: 12px;
        color: var(--text-muted);
        background: transparent;
        border: none;

        &.is-active {
          background: #fff;
          color: #111;
          font-weight: 700;
        }
      }

      &__code {
        margin: 0;
        padding: 20px;
        overflow-x: auto;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 13px;
        line-height: 1.7;
        color: #e5e7eb;
        white-space: pre-wrap;
        word-break: break-all;
      }

      .token-keyword {
        color: #7dd3fc;
      }

      .token-string {
        color: #bef264;
      }

      .token-url {
        color: #e5e7eb;
      }
    }
  }
`;

export { Dashboard };
