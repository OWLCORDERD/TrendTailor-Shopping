'use client';

import React, { useContext } from 'react';
import { ModalContext } from '../../../../../context/ModalContext';
import {
  PRIVACY_OFFICER,
  PRIVACY_POLICY_EFFECTIVE_DATE,
  PRIVACY_POLICY_INTRO,
  PRIVACY_POLICY_SECTIONS,
} from '@/shared/constants/privacy-policy';

// 2026.11.30 개인정보처리방침 모달 컨텐츠
// - 호출: modalOpen({ title: '개인정보처리방침', type: 'privacy', dynamicComponent: 'PrivacyPolicy' })
// - 문구 데이터는 shared/constants/privacy-policy.ts에서 관리
const PrivacyPolicy = () => {
  const { contents } = useContext(ModalContext);

  return (
    <article className='privacy-policy' aria-labelledby='privacy-policy-title'>
      <div className='privacy-policy__head'>
        <h2 id='privacy-policy-title' className='privacy-policy__title'>
          {contents?.title || '개인정보처리방침'}
        </h2>
        <p className='privacy-policy__date'>
          시행일 {PRIVACY_POLICY_EFFECTIVE_DATE}
        </p>
      </div>

      <div className='privacy-policy__body' tabIndex={0}>
        <p className='privacy-policy__intro'>{PRIVACY_POLICY_INTRO}</p>

        {PRIVACY_POLICY_SECTIONS.map(section => (
          <section
            key={section.id}
            className='privacy-policy__section'
            aria-labelledby={`privacy-${section.id}`}
          >
            <h3 id={`privacy-${section.id}`}>{section.title}</h3>

            {section.lead && <p>{section.lead}</p>}

            {section.table && (
              <div className='privacy-policy__table'>
                <table>
                  <thead>
                    <tr>
                      {section.table.head.map(head => (
                        <th key={head} scope='col'>
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map(row => (
                      <tr key={row[0]}>
                        {row.map((cell, index) =>
                          index === 0 ? (
                            <th key={index} scope='row'>
                              {cell}
                            </th>
                          ) : (
                            <td key={index}>{cell}</td>
                          )
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {section.paragraphs?.map(paragraph => (
              <p key={paragraph}>{paragraph}</p>
            ))}

            {section.list && (
              <ul>
                {section.list.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section
          className='privacy-policy__section'
          aria-labelledby='privacy-officer'
        >
          <h3 id='privacy-officer'>11. 개인정보 보호책임자</h3>
          <p>
            개인정보 처리에 관한 문의, 불만 처리, 피해 구제는 아래 책임자에게
            요청할 수 있습니다.
          </p>
          <dl className='privacy-policy__officer'>
            <div>
              <dt>책임자</dt>
              <dd>
                {PRIVACY_OFFICER.name || '확인 중'} ({PRIVACY_OFFICER.role})
              </dd>
            </div>
            <div>
              <dt>이메일</dt>
              <dd>
                {PRIVACY_OFFICER.email ? (
                  <a href={`mailto:${PRIVACY_OFFICER.email}`}>
                    {PRIVACY_OFFICER.email}
                  </a>
                ) : (
                  '확인 중'
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section
          className='privacy-policy__section'
          aria-labelledby='privacy-change'
        >
          <h3 id='privacy-change'>12. 개인정보처리방침의 변경</h3>
          <p>
            이 개인정보처리방침은 {PRIVACY_POLICY_EFFECTIVE_DATE}부터
            적용됩니다. 내용이 바뀌는 경우 시행 전에 공지사항으로 알립니다.
          </p>
        </section>
      </div>
    </article>
  );
};

export default PrivacyPolicy;
