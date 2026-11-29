import type { IconType } from 'react-icons';
import { LuSparkles, LuShoppingBag, LuLayoutDashboard } from 'react-icons/lu';

interface PipelineStep {
  step: string;
  title: string;
  desc: string;
  icon: IconType;
}

// 월별 데이터 파이프라인(키워드 생성 → 의류 수집 → 대시보드 갱신)을 소비자 관점 문장으로 설명
const pipelineSteps: PipelineStep[] = [
  {
    step: '01',
    title: '키워드 선정',
    desc: 'AI 트렌드 분석가가 이달의 한국 패션 트렌드 키워드를 골라 정리합니다.',
    icon: LuSparkles,
  },
  {
    step: '02',
    title: '의류 수집',
    desc: '키워드마다 Google 쇼핑에서 판매 중인 의류를 찾아 모읍니다.',
    icon: LuShoppingBag,
  },
  {
    step: '03',
    title: '대시보드 반영',
    desc: '수집이 끝나면 순위와 그래프가 새 데이터로 바로 바뀝니다.',
    icon: LuLayoutDashboard,
  },
];

const AboutPipeline = () => {
  return (
    <section className="about-pipeline" aria-labelledby="about-pipeline-title">
      <div className="about-head">
        <h2 id="about-pipeline-title" className="about-head__title">
          매달 자동화된 파이프라인 단계를 거쳐 갱신합니다
        </h2>
        <p className="about-head__desc">
          매달 달라지는 트렌드를 파악하여 더욱 정확한 데이터를 보여 주기 위한
          순서입니다.
        </p>
      </div>

      <ol className="about-pipeline__list">
        {pipelineSteps.map(({ step, title, desc, icon: Icon }) => (
          <li key={step} className="about-pipeline__item">
            <span className="about-pipeline__num" aria-hidden="true">
              {step}
            </span>
            <Icon className="about-pipeline__icon" aria-hidden="true" />
            <h3 className="about-pipeline__title">{title}</h3>
            <p className="about-pipeline__desc">{desc}</p>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default AboutPipeline;
