import { RANKING_CRITERIA } from '@/feature/trend/jobs/keyword-ranking';

interface AiUsageRow {
  step: string;
  tool: string;
  review: string;
}

/**
 * 2026.12.13 데이터 수집 방법 · AI 사용 범위 · 제작자 고지 (SEO 이슈 H2)
 * - Google 검색 가이드의 Who / How / Why 기준: 누가 만들었는지, 어떻게 수집·생성했는지 공개
 * - 인공지능기본법 생성형 AI 사전 고지 대응: AI가 만든 결과와 사람이 검토하는 범위를 구분해 표시
 * - 수집 로직 변경 시 이 문구도 함께 갱신할 것 (generate-keyword.jobs.ts, serpApi.service.ts, keyword-ranking.ts)
 */
const aiUsageRows: AiUsageRow[] = [
  {
    step: '트렌드 키워드와 설명, 연관 스타일, 시즌 생성',
    tool: 'OpenAI gpt-4o-mini, 한국 패션 트렌드 분석가 역할 지시문',
    review: '사람의 검토 없이 그대로 반영',
  },
  {
    step: '키워드별 의류 수집',
    tool: 'Google Shopping 검색(SerpApi), 정해진 수집 규칙',
    review: '사람의 검토 없이 자동으로 반영',
  },
  {
    step: '키워드 순위 계산',
    tool: '정해진 계산 규칙(리뷰 수 합계)',
    review: '개발자가 결과를 검토해 관련 없는 데이터를 걸러 내고, 문제가 있으면 로직을 수정',
  },
  {
    step: 'Trendly 추천 의류와 추천 이유',
    tool: 'OpenAI gpt-4o-mini',
    review: '답변은 바로 표시되며, 개발자가 결과를 검토해 관련 없는 의류를 걸러 내고 문제가 있으면 로직을 수정',
  },
];

const AboutMethod = () => {
  return (
    <section
      id="method"
      className="about-method"
      aria-labelledby="about-method-title"
    >
      <div className="about-head">
        <h2 id="about-method-title" className="about-head__title">
          데이터와 AI 사용 안내
        </h2>
        <p className="about-head__desc">
          TrendTailor 추천 의류 데이터가 어디서 오고, AI가 어디에 쓰이는지 밝힙니다.
        </p>
      </div>

      <div className="about-method__grid">
        <div className="about-method__block">
          <h3 className="about-method__title">수집 방법</h3>
          <dl className="about-method__facts">
            <div>
              <dt>키워드 선정</dt>
              <dd>
                매월 관리자가 마이홈의 데이터 수집 관리 메뉴에서 수집을
                실행하면, OpenAI의 gpt-4o-mini 모델이 한국 패션 트렌드 분석가
                역할 지시문에 따라 패션 스타일 키워드 8~12개를 제안합니다.
                모델은 실시간 검색량이나 판매 데이터를 조회하지 않으며, 학습한
                지식을 바탕으로 한 후보입니다. 이미 있는 키워드와 이름이나 영문
                별칭이 겹치면 새로 만들지 않고 갱신합니다.
              </dd>
            </div>
            <div>
              <dt>의류 수집</dt>
              <dd>
                키워드마다 영문 별칭으로 Google Shopping을 한 번
                검색하고(SerpApi, 한국 지역 설정) 검색된 상품을 저장합니다.
                가격, 평점, 리뷰 수는 수집 시점에 Google Shopping에 표시된
                값이라 판매처의 현재 정보와 다를 수 있습니다. 상의, 하의, 신발
                분류는 상품명으로 자동 분류해 틀릴 수 있습니다.
              </dd>
            </div>
            <div>
              <dt>순위 기준</dt>
              <dd>
                <ol className="about-method__criteria">
                  {RANKING_CRITERIA.map(line => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>
                리뷰 수는 판매량이 아니라 관심도를 가늠하는 지표입니다.
              </dd>
            </div>
            <div>
              <dt>한계</dt>
              <dd>
                키워드당 검색 1회의 결과라 시장 전체를 대표하지 않습니다.
              </dd>
            </div>
          </dl>
        </div>

        <div className="about-method__block">
          <h3 className="about-method__title">AI 사용 범위</h3>
          <div className="about-method__table-wrap">
            <table className="about-method__table">
              <thead>
                <tr>
                  <th scope="col">단계</th>
                  <th scope="col">만드는 방법</th>
                  <th scope="col">사람의 검토</th>
                </tr>
              </thead>
              <tbody>
                {aiUsageRows.map(row => (
                  <tr key={row.step}>
                    <th scope="row">{row.step}</th>
                    <td>{row.tool}</td>
                    <td>{row.review}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="about-note">
            AI가 작성한 키워드 설명과 추천 이유는 사실과 다를 수 있습니다.
            키워드 생성 지시문(프롬프트)은 결과를 보며 계속 검토하고 있습니다.
          </p>
        </div>
      </div>

      <div className="about-method__maker">
        <h3 className="about-method__title">만든 사람</h3>
        <p>
          임민혁, 프론트엔드 개발자. TrendTailor는 개인 포트폴리오 프로젝트로
          직접 만들고 운영합니다.
        </p>
        <a
          className="about-link"
          href="https://github.com/OWLCORDERD"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub에서 보기
        </a>
      </div>
    </section>
  );
};

export default AboutMethod;
