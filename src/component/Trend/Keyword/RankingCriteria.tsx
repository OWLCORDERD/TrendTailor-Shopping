import { RANKING_CRITERIA } from '@/feature/trend/jobs/keyword-ranking';

/**
 * 2026.12.07 순위 산정 기준 안내 (목록·상세 공용)
 * - 대시보드 그래프와 같은 공용 모듈의 기준 문구를 그대로 노출해 화면과 로직이 어긋나지 않도록 함
 */
const RankingCriteria = ({ className = '' }: { className?: string }) => (
  <section
    className={`tk-criteria ${className}`.trim()}
    aria-labelledby="tk-criteria-title"
  >
    <h2 id="tk-criteria-title" className="tk-criteria__title">
      순위 산정 기준
    </h2>
    <ol className="tk-criteria__list">
      {RANKING_CRITERIA.map(line => (
        <li key={line}>{line}</li>
      ))}
    </ol>
  </section>
);

export default RankingCriteria;
