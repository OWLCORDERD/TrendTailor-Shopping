'use client';

import React, { useContext, useState } from 'react';
import { AlertToast } from '@/hooks/useToastify';
import { ModalContext } from '../../../context/ModalContext';
import SerpApiService from '@/feature/trend/services/api/serpApi.service';
import {
  ENGINE_LABEL,
  EngineResponseMeta,
  SHOPPING_ENGINES,
  ShoppingEngine,
  summarizeItems,
} from '@/feature/trend/services/api/shopping-engine';

const MAX_QUERIES = 3; // TT-SVC-1 완료 기준: 키워드 3개 × 엔진 3개

interface compareRow {
  query: string;
  engine: ShoppingEngine;
  success: boolean;
  message: string;
  meta: EngineResponseMeta | null;
  summary: ReturnType<typeof summarizeItems>;
  samplePrice: string; // 원본 가격 표기 (통화 확인용)
  sampleSeller: string;
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

const FILL_COLUMNS = [
  ['price', '가격'],
  ['seller', '판매처'],
  ['thumbnail', '이미지'],
  ['rating', '평점'],
  ['reviews', '리뷰'],
] as const;

// 노션 기록용 마크다운 (표 + 엔진별 원본 필드)
const toMarkdown = (rows: compareRow[]) => {
  const head = [
    '검색어',
    '엔진',
    '결과 수',
    '한글 상품명',
    ...FILL_COLUMNS.map(([, label]) => label),
    '가격 표기 예',
    '처리 시간',
    '비고',
  ];
  const lines = [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`];

  for (const row of rows) {
    lines.push(
      `| ${[
        row.query,
        ENGINE_LABEL[row.engine],
        row.success ? String(row.summary.total) : '실패',
        percent(row.summary.koreanTitleRatio),
        ...FILL_COLUMNS.map(([key]) => percent(row.summary.fill[key])),
        row.samplePrice || '-',
        row.meta?.totalTimeTaken != null ? `${row.meta.totalTimeTaken}s` : '-',
        row.message || row.meta?.error || '',
      ]
        .map(cell => cell.replace(/\|/g, '/'))
        .join(' | ')} |`
    );
  }

  lines.push('', '엔진별 원본 필드 (shopping_results 항목)');
  for (const engine of SHOPPING_ENGINES) {
    const keys = rawKeysByEngine(rows, engine);
    if (keys.length > 0) lines.push(`- ${ENGINE_LABEL[engine]}: ${keys.join(', ')}`);
  }

  return lines.join('\n');
};

const rawKeysByEngine = (rows: compareRow[], engine: ShoppingEngine) =>
  Array.from(
    new Set(rows.filter(row => row.engine === engine).flatMap(row => row.meta?.rawKeys ?? []))
  ).sort();

/**
 * 2026.12.14. 관리자 마이홈 > SerpApi 검색엔진별 응답 비교 (TT-SVC-1)
 * - 같은 검색어를 엔진마다 한 번씩 조회해 결과 수, 한글 상품명 비율, 필드 채움률을 비교
 * - 결과는 DB에 저장하지 않고, 마크다운으로 복사해 노션 기록에 붙여 넣는다.
 */
const EngineCompare = ({ disabled }: { disabled: boolean }) => {
  const { modalOpen } = useContext(ModalContext);
  const [queries, setQueries] = useState<string[]>(Array(MAX_QUERIES).fill(''));
  const [engines, setEngines] = useState<ShoppingEngine[]>(SHOPPING_ENGINES);
  const [rows, setRows] = useState<compareRow[]>([]);
  const [progress, setProgress] = useState<string>('');

  const activeQueries = queries.map(query => query.trim()).filter(Boolean);
  const searchCost = activeQueries.length * engines.length;
  const running = progress !== '';

  const toggleEngine = (engine: ShoppingEngine) => {
    setEngines(prev =>
      prev.includes(engine)
        ? prev.filter(item => item !== engine)
        : SHOPPING_ENGINES.filter(item => item === engine || prev.includes(item))
    );
  };

  const runCompare = async () => {
    const serpApi = new SerpApiService();
    const nextRows: compareRow[] = [];
    setRows([]);

    for (const query of activeQueries) {
      for (const engine of engines) {
        setProgress(`${query} · ${ENGINE_LABEL[engine]} 조회 중`);
        const result = await serpApi.searchByQuery(query, engine);
        const first = result.clothesData[0];

        nextRows.push({
          query,
          engine,
          success: result.success,
          message: result.message ?? '',
          meta: result.meta,
          summary: summarizeItems(result.clothesData),
          samplePrice: first?.priceText ?? '',
          sampleSeller: first?.seller ?? '',
        });
        setRows([...nextRows]);
      }
    }

    setProgress('');
  };

  const confirmCompare = () => {
    modalOpen?.({
      title: '검색엔진 응답 비교',
      content: `검색어 ${activeQueries.length}개 × 검색엔진 ${engines.length}개로 SerpApi 검색을 ${searchCost}회 실행합니다. 결과는 저장하지 않습니다. (1시간 안에 같은 검색어를 다시 조회하면 SerpApi 캐시로 차감되지 않습니다) 진행하시겠습니까?`,
      type: 'code',
      fn: () => {
        void runCompare();
      },
    });
  };

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(toMarkdown(rows));
      AlertToast({ str: '비교 결과를 마크다운으로 복사했습니다.', type: 'success', theme: 'dark' });
    } catch {
      AlertToast({ str: '클립보드 복사에 실패했습니다.', type: 'error', theme: 'dark' });
    }
  };

  return (
    <section className='engine-compare' aria-labelledby='engine-compare-title'>
      <h3 id='engine-compare-title'>검색엔진 응답 비교</h3>
      <p>
        같은 검색어를 엔진마다 한 번씩 조회해 결과 수, 한글 상품명 비율, 필드가 채워진 비율을 비교합니다. 수집 엔진을
        정하기 전 기록용이며 DB에는 저장하지 않습니다.
      </p>

      <div className='engine-compare__form'>
        {queries.map((query, index) => (
          <label key={index}>
            <span>검색어 {index + 1}</span>
            <input
              type='text'
              value={query}
              placeholder={['예: 고프코어 패션', '예: gorpcore fashion', '예: 발레코어 플랫슈즈'][index]}
              disabled={running}
              onChange={e =>
                setQueries(prev => prev.map((item, idx) => (idx === index ? e.target.value : item)))
              }
            />
          </label>
        ))}
      </div>

      <fieldset className='engine-select'>
        <legend>비교할 검색엔진</legend>
        {SHOPPING_ENGINES.map(engine => (
          <label key={engine}>
            <input
              type='checkbox'
              checked={engines.includes(engine)}
              disabled={running}
              onChange={() => toggleEngine(engine)}
            />
            <span>{ENGINE_LABEL[engine]}</span>
          </label>
        ))}
      </fieldset>

      <div className='admin-actions'>
        <button
          type='button'
          className='admin-button is-secondary'
          disabled={disabled || running || searchCost === 0}
          onClick={confirmCompare}
        >
          {running ? '비교 중...' : `비교 실행 (검색 ${searchCost}회)`}
        </button>
        {rows.length > 0 && !running && (
          <button type='button' className='admin-button is-secondary' onClick={copyMarkdown}>
            마크다운 복사
          </button>
        )}
      </div>

      <p className='engine-compare__status' aria-live='polite'>
        {progress}
      </p>

      {rows.length > 0 && (
        <>
          <div className='engine-compare__table-wrap'>
            <table className='engine-compare__table' aria-labelledby='engine-compare-title'>
              <thead>
                <tr>
                  <th scope='col'>검색어</th>
                  <th scope='col'>엔진</th>
                  <th scope='col'>결과 수</th>
                  <th scope='col'>한글 상품명</th>
                  {FILL_COLUMNS.map(([key, label]) => (
                    <th scope='col' key={key}>
                      {label}
                    </th>
                  ))}
                  <th scope='col'>가격 표기 예</th>
                  <th scope='col'>처리 시간</th>
                  <th scope='col'>비고</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(row => (
                  <tr key={`${row.query}-${row.engine}`} data-status={row.success ? 'done' : 'failed'}>
                    <td>{row.query}</td>
                    <td>{ENGINE_LABEL[row.engine]}</td>
                    <td>{row.success ? row.summary.total : '실패'}</td>
                    <td>{percent(row.summary.koreanTitleRatio)}</td>
                    {FILL_COLUMNS.map(([key]) => (
                      <td key={key}>{percent(row.summary.fill[key])}</td>
                    ))}
                    <td>{row.samplePrice || '-'}</td>
                    <td>{row.meta?.totalTimeTaken != null ? `${row.meta.totalTimeTaken}s` : '-'}</td>
                    <td>{row.message || row.meta?.error || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className='engine-compare__keys'>
            {SHOPPING_ENGINES.map(engine => {
              const keys = rawKeysByEngine(rows, engine);
              if (keys.length === 0) return null;
              return (
                <div key={engine}>
                  <dt>{ENGINE_LABEL[engine]} 원본 필드</dt>
                  <dd>{keys.join(', ')}</dd>
                </div>
              );
            })}
          </dl>
        </>
      )}
    </section>
  );
};

export default EngineCompare;
