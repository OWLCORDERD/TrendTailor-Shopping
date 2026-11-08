# 데이터 수집 파이프라인 개선 및 키워드 상세 페이지 아키텍처

- **작성일:** 2026-11-09
- **상태:** 제안 (Proposed) — 5장 결정 사항 확정 후 착수
- **범위:** 월별 수집 파이프라인 데이터 모델 보완, 월별 스냅샷 집계 단계 추가, `/trend/[slug]` 키워드 상세 페이지(Figma 시안 A · Insight Report) 구현 구조
- **관련 디자인:** Figma `TrendTailor` 파일 > `시안 A · Insight Report (Desktop 1440)` (node `2346:131`), `Design Guide v2 (Tokens)` (node `2343:81`)

---

## 1. 배경과 목표

메인 대시보드의 키워드 연관 그래프(`KeywordForceGraph.jsx`)에서 키워드 하나를 골라 깊게 보는 **상세 페이지**를 추가한다. 상세 페이지는 "이번 달 이 키워드가 왜, 얼마나 뜨는지"를 보여주는 분석 리포트 형태이며, 다음 정보를 제공한다.

| 영역 | 내용 |
|---|---|
| Hero | 순위, 전월 대비 순위 변화, 키워드명·별칭·설명, 시즌·카테고리 태그, Trendly 상담 CTA, 연관 키워드 그래프 |
| KPI | 수집 의류 수(카테고리별), 참여 브랜드 수, 총 리뷰 수, 평균·중앙 가격 |
| 인사이트 | 가격대 분포, 브랜드 점유 TOP 5, Trendly AI 요약 |
| 대표 아이템 | 카테고리 탭 + 리뷰 많은 순 상품 그리드 |
| 연관 키워드 | 브랜드를 공유하는 키워드(유사도), 이전/다음 순위 이동 |

**목표**

1. 상세 페이지 1개 생성 시 Firestore 읽기를 **문서 1~2건**으로 제한한다.
2. 대시보드 · 그래프 · 상세 페이지의 순위가 **항상 같은 계산 로직**에서 나오도록 한다.
3. "이번 달" 기준 순위와 **전월 대비 변화**를 계산할 수 있는 데이터 구조를 갖춘다.
4. SerpApi 무료 한도(월 250회)와 Vercel Hobby 함수 제한(10초)을 넘지 않는다.

---

## 2. 현재 구조에서 확인한 문제

코드에서 확인한 사실이다. 각 항목은 상세 페이지 수치의 정확도에 직접 영향을 준다.

| # | 문제 | 근거 | 영향 |
|---|---|---|---|
| A | **수집 월(month) 개념이 없다.** 키워드 문서는 삭제되지 않고 누적되며, 의류 수집은 저장된 키워드 전체를 대상으로 한다. | `collect-clothes.jobs.ts:95`, `dashboard.service.ts:41-44` | 순위가 "이번 달"이 아니라 **누적 의류 전체** 기준이 된다. SerpApi 사용량이 매달 증가한다. 전월 대비 순위 변화를 계산할 수 없다. |
| B | **`createdAt`이 upsert할 때마다 덮어써진다.** `merge: true`로 저장하면서 `createdAt: serverTimestamp()`를 함께 쓴다. | `trend.repository.ts:276-284` | 상품의 최초 수집일이 사라진다. 기존 데이터로는 수집 월을 정확히 복원할 수 없다. |
| C | **의류 ↔ 키워드가 slug가 아니라 이름 문자열로 연결된다.** | `clothes.service.ts:67` (`keywordName: keyword.name`) | URL은 `/trend/[slug]`인데 데이터는 이름으로 묶인다. 키워드 갱신 시 name이 바뀌면 같은 키워드의 집계가 둘로 갈라진다. |
| D | **연관 링크를 같은 랭킹 구간 안에서만 계산한다.** | `build-graph.jobs.ts:180-217` | 3위 키워드와 15위 키워드의 관계가 나오지 않는다. |
| E | **그래프 노드 ID가 `kw_${name}`이다.** | `build-graph.jobs.ts:168` | 노드 클릭으로 상세 페이지로 이동할 수 없다. |
| F | **topBrands가 소문자로 정규화된 값으로 저장된다.** | `build-graph.jobs.ts:121` | 화면에 "the north face"처럼 표시된다. 표시용 원래 표기를 따로 보관해야 한다. |

**확인 필요 (추론)**

- 저장소에 `firestore.rules`가 없다. 파이프라인은 브라우저에서 Firebase 클라이언트 SDK로 쓰기를 하고, 인증은 Firebase Auth가 아닌 NextAuth를 사용한다. 따라서 Firestore 규칙이 **비로그인 쓰기를 허용하고 있을 가능성**이 있다. Firebase 콘솔에서 규칙을 확인해야 한다. 서버(Server Action)에서 클라이언트 SDK로 쓰는 신규 단계도 같은 규칙의 적용을 받는다.
- 스냅샷 생성 Server Action이 10초 안에 끝나는지는 의류 문서 수에 달려 있다. 착수 전 `TrendClothesRepository.getClothesCount()`로 건수를 확인하고 로컬에서 실행 시간을 측정한다.

---

## 3. 파이프라인 개선 작업

### 3-1. 키워드 컬렉션 `trend-keywords/{slug}`

| 변경 | 내용 |
|---|---|
| 필드 추가 | `lastSeenMonth: 'YYYY-MM'` — 키워드 생성 단계에서 그 달에 생성·갱신된 키워드에 기록 |
| 수집 대상 한정 | 의류 수집은 `lastSeenMonth === 이번 달`인 키워드만 대상으로 한다 (문제 A 해결, SerpApi 사용량 고정) |

"이번 달"은 파이프라인 실행 시점의 **KST 기준 `YYYY-MM`** 으로 정하고, 한 번의 파이프라인 실행 동안 같은 값을 모든 단계에 전달한다.

### 3-2. 의류 컬렉션 `clothes/{productId}`

| 변경 | 내용 |
|---|---|
| 필드 추가 | `keywordSlug` — 키워드 연결 기준을 이름에서 slug로 변경 (문제 C) |
| 필드 추가 | `collectedMonth: 'YYYY-MM'` (문제 A) |
| 버그 수정 | `createdAt` 덮어쓰기 제거 (문제 B). `firstSeenAt`을 최초 저장 시에만 기록하거나, payload에서 `createdAt`을 빼고 `updatedAt`만 갱신 |

> 같은 상품이 여러 달에 걸쳐 수집되면 `productId` 문서 하나에 `collectedMonth`가 최신 월로 덮어써진다. 월별 순위 계산에는 "이번 달에 수집됐는가"만 필요하므로 문제가 없지만, 과거 월의 의류 목록을 다시 계산할 수는 없다. 과거 월 데이터는 3-3의 스냅샷에 보존한다.

### 3-3. 신규 컬렉션: 월별 스냅샷 `trend-rankings`

```
trend-rankings/{YYYY-MM}                     ← 대시보드용 월 요약 (문서 1개)
  month, generatedAt, totalKeywords, itemCount
  ranking: [{ slug, name, rank, prevRank, totalReviews, clothesCount, brandCount }]

trend-rankings/{YYYY-MM}/keywords/{slug}     ← 상세 페이지 1개 = 문서 1개
  slug, name, aliases, description, season, category   ← trend-keywords에서 복사
  rank, prevRank, rankDelta                            ← 첫 달은 null → "NEW"
  kpi: {
    clothesCount, brandCount, totalReviews, avgPrice, medianPrice,
    categoryCounts: { 상의, 하의, 신발 }
  }
  priceHistogram: [{ label, min, max, count }]
  brandShare: [{ brand, count, ratio }]                ← top 5, brand는 원래 표기
  related: [{ slug, name, rank, similarity, sharedBrands[] }]   ← 전체 키워드 대상
  topItems: [{ productId, title, thumbnail, link, price, brand, category, rating, reviews }]  ← 리뷰 순 40개
  aiSummary: { bullets[], model, generatedAt } | null
```

- **문서 크기 추정:** 상품 40개 × 약 0.5KB + 나머지 필드 ≈ 30KB. Firestore 문서 한도 1MB의 약 3%.
- **읽기 비용:** 상세 페이지 생성 1회당 문서 1건 (+ 최신 월 확인용 1건).
- 키워드 메타(설명, 별칭 등)를 스냅샷에 복사해 두므로, 다음 달 키워드 문서가 갱신돼도 과거 월 스냅샷은 그 달 기준으로 유지된다.

### 3-4. 집계 로직 (domain 계층)

현재 `BuildGraphJob`에 섞여 있는 계산을 **Firestore를 모르는 순수 함수**로 분리하고, 그래프 · KPI · 스냅샷이 모두 같은 함수를 사용한다.

| 함수 | 역할 | 기존/신규 |
|---|---|---|
| `aggregateByKeyword(clothes)` | 키워드별 브랜드 집합, 리뷰 합계, 의류 수, 가격 목록 | `BuildGraphJob.buildKeywordAggregates`에서 분리 |
| `rankKeywords(aggregates)` | 리뷰 수 → 의류 수 → 이름 순 정렬 및 순위 부여 | `BuildGraphJob.sortKeywordsByRank`에서 분리 |
| `computeRankDelta(current, prevRanking)` | 전월 순위와의 차이 | 신규 |
| `buildSimilarityLinks(aggregates)` | 자카드 유사도 링크, **구간 제한 없음** (문제 D) | `BuildGraphJob.buildLinks`에서 분리 |
| `buildKeywordDetail(aggregate, clothes)` | 가격 분포, 중앙값, 브랜드 점유(원래 표기), 카테고리별 개수, topItems | 신규 |
| `toEgoGraph(detail)` | 중심 키워드 + 연관 키워드 그래프 데이터 | 신규 |

계산량: 키워드 30개 기준 유사도 쌍 435개로 부담이 없다.

### 3-5. 그래프 렌더러

- `KeywordNode`에 `slug`를 추가하고 노드 ID를 slug 기반으로 변경한다 (문제 E).
- `D3TrendGraphManager`(`shared/lib/d3-graph-manager.ts`)는 그대로 재사용한다. 상세 페이지는 렌더러에 모드를 추가하지 않고 `toEgoGraph()`로 **넘겨주는 데이터만 바꾼다.**
- 노드 클릭 콜백 옵션을 추가해 `router.push('/trend/' + slug)`로 이동한다. 대시보드 그래프에도 같이 적용한다.

### 3-6. 파이프라인 단계 (AdminPipeline)

```
1. 키워드 생성    (기존 + lastSeenMonth 기록)
2. 의류 수집      (기존 + 대상 한정, keywordSlug · collectedMonth 저장)
3. 스냅샷 생성    (신규) 관리자 권한 확인 Server Action 1회 호출
4. AI 요약 생성   (신규) 키워드별 짧은 요청 반복 — 2단계와 같은 방식으로 10초 제한 회피
5. 재검증         (확장) revalidatePath('/') + revalidatePath('/trend/[slug]', 'page')
```

| 단계 | 실행 위치 | 외부 비용 | 재실행 안전성 |
|---|---|---|---|
| 3. 스냅샷 생성 | Server Action (`build-snapshot.action.ts`) | 없음 (Firestore 읽기 N + 쓰기 약 21) | 같은 월 문서를 덮어쓰므로 안전 |
| 4. AI 요약 | 클라이언트 루프 → `/api/recommendOpenAI` | `gpt-4o-mini` 월 약 20회 | **이번 달 `aiSummary`가 있으면 건너뛴다** (비용 중복 방지) |

3단계가 10초를 넘으면 키워드 단위로 나눠 호출하는 방식으로 바꾼다.

---

## 4. 상세 페이지 아키텍처

### 4-1. 데이터 흐름

```
[Admin 브라우저] ── 1, 2 ──▶ Firestore: trend-keywords, clothes
       │
       ├── 3 Server Action ──▶ clothes 1회 읽기 ─▶ domain 순수 함수 ─▶ trend-rankings/{month}/...
       ├── 4 키워드별 요청 ───▶ /api/recommendOpenAI ─▶ keywords/{slug}.aiSummary
       └── 5 revalidatePath ─▶ ISR 재생성
                                      │
[사용자] ─▶ /trend/[slug] (ISR) ─▶ trend-rankings/{latest}/keywords/{slug} 1건 읽기
```

### 4-2. 폴더 구조

```
src/feature/trend/
  domain/                              ← 순수 함수, Firestore 의존 없음
    keyword-aggregate.ts
    ranking.ts
    similarity.ts
    keyword-detail.ts
    ego-graph.ts
  jobs/
    build-graph.jobs.ts                ← domain 함수 사용으로 정리
    build-monthly-snapshot.jobs.ts     ← 신규: domain 조합 → 스냅샷 객체
    generate-keyword-summary.jobs.ts   ← 신규: AI 요약
  repositories/
    trend-snapshot.repository.ts       ← 신규: 스냅샷 읽기/쓰기
  services/
    keyword-detail.service.ts          ← 신규: getKeywordDetail(slug), getLatestMonth()
  actions/
    build-snapshot.action.ts           ← 신규: 관리자 권한 확인 후 스냅샷 생성
    revalidate-dashboard.action.ts     ← 상세 페이지 경로까지 재검증하도록 확장

src/app/trend/[slug]/page.tsx          ← revalidate = 86400, generateStaticParams(TOP 20),
                                         generateMetadata(SEO), 문서 없으면 notFound()
src/component/TrendDetail/
  Hero.tsx
  KpiRow.tsx
  PriceHistogram.tsx
  BrandShare.tsx
  AiSummary.tsx
  ProductGrid.tsx                      ← 'use client' (카테고리 탭 · 정렬은 클라이언트)
  RelatedKeywords.tsx
  RankNavigator.tsx
  EgoGraph.jsx                         ← 'use client' (d3)
src/styles/TrendDetail/index.ts        ← Figma Design Guide v2 토큰 사용
```

### 4-3. 렌더링 전략

| 항목 | 결정 | 이유 |
|---|---|---|
| 렌더링 | ISR (`revalidate = 86400`) + 파이프라인 완료 시 on-demand 재검증 | 메인 대시보드와 같은 방식. 데이터가 월 1회만 바뀐다 |
| 사전 생성 | `generateStaticParams`로 최신 월 TOP 20 | 나머지 slug는 첫 요청 시 생성 (`dynamicParams` 기본값) |
| 오류 처리 | 서비스에서 Firestore 오류를 그대로 throw | `getDashboardData`와 동일하게, ISR이 빈 페이지 대신 직전 성공 페이지를 유지 |
| 클라이언트 전송 데이터 | 스냅샷 문서만 전달 | 의류 원본 목록은 내려보내지 않음 |
| SEO | `generateMetadata`로 키워드명·설명 기반 title/description, canonical `/trend/{slug}` | 키워드별 색인 가능한 페이지가 생긴다 (`docs/SEO-AUDIT-GUIDE.md` 콘텐츠 품질 개선과 연결) |

### 4-4. 설계 선택 기록

**스냅샷 미리 계산 vs 요청 시 계산** → **미리 계산 채택**

- 요청 시 계산하면 ISR 재생성마다 `의류 N건 × (대시보드 1 + 상세 20)`을 읽는다.
- 단점은 파이프라인 단계가 하나 늘어나는 것뿐이고, 과거 월 데이터 보존이라는 이점이 생긴다.

**topItems 문서 포함 vs 상품 목록 API 분리** → **1차는 문서 포함**

- 키워드당 상품이 100건 남짓이라 40개면 대표 아이템 용도로 충분하다.
- API를 분리하면 Firestore 복합 인덱스(`keywordSlug` + `collectedMonth` + `reviews`)와 페이지네이션이 필요하다.
- "더보기"가 실제로 필요해지면 `GET /api/trend/[slug]/items`를 추가한다.

**대시보드 스냅샷 전환 시점** → **마지막 단계**

- 처음부터 바꾸면 정상 동작 중인 대시보드까지 영향을 받는다. 상세 페이지로 스냅샷을 먼저 검증한 뒤 전환한다.

---

## 5. 결정 필요 사항

| # | 질문 | 선택지 | 권장 |
|---|---|---|---|
| 1 | 지난달 상세 페이지를 노출할까? | (a) 최신 월만 / (b) `?month=YYYY-MM`로 과거 월 조회 | **(a)**. 스냅샷을 월별로 저장하므로 나중에 (b)를 추가해도 데이터 구조는 바뀌지 않는다 |
| 2 | 이번 달 순위에서 빠진 키워드 URL은? | (a) 404 / (b) 마지막으로 순위에 있던 월 스냅샷 노출 | **(b)**. 이미 외부에 공유·색인된 링크를 살릴 수 있다 |
| 3 | 기존 의류 데이터를 보정할까? | (a) `keywordSlug` · `collectedMonth` 일괄 보정 / (b) 이번 달 수집부터 새로 시작 | **(b)**. `createdAt`이 덮어써져 보정해도 월이 부정확하다. 대신 SerpApi를 키워드 수만큼 한 번 더 사용한다 |

---

## 6. 작업 단계와 검증

회사 업무와 병행하므로 **주말 1회 = 1단계**를 기준으로 나눈다. 각 단계는 독립적으로 배포 가능하다.

| 단계 | 범위 | 완료 기준 / 검증 방법 |
|---|---|---|
| **1. 데이터 정리** | 3-1, 3-2 (lastSeenMonth, keywordSlug, collectedMonth, createdAt 수정) + 결정 3 반영 | 의류 문서마다 `keywordSlug` 존재. 수집을 다시 실행해도 `firstSeenAt`이 유지됨. 수집 대상 키워드 수 = 이번 달 키워드 수 |
| **2. 집계 + 스냅샷** | 3-4 domain 분리, 3-3 스냅샷 job · repository · action | **스냅샷 순위가 기존 `BuildGraphJob` 결과와 일치.** 테스트 프레임워크가 없으므로 두 결과를 비교하는 개발용 스크립트로 확인. `npm run build` 통과 |
| **3. 상세 페이지** | `/trend/[slug]`, Hero · KPI · 인사이트 · 상품 · 연관 키워드 (AI 요약 제외) | TOP 20 정적 생성 확인. 없는 slug → 404 (또는 결정 2 반영). `rankDelta`가 null이면 "NEW" 표시 |
| **4. 그래프 · AI · 대시보드 전환** | 3-5 slug 노드 · 노드 클릭 이동, EgoGraph, 3-6 AI 요약 단계, 대시보드 스냅샷 읽기 | 대시보드 노드 클릭 → 상세 이동. AI 단계 재실행 시 OpenAI 호출 수 증가 없음. 대시보드 수치가 전환 전후 동일 |

### 착수 전 체크리스트

- [ ] Firebase 콘솔에서 Firestore 보안 규칙 확인 (2장 "확인 필요")
- [ ] `getClothesCount()`로 의류 문서 수 확인, 스냅샷 생성 시간 로컬 측정
- [ ] 5장 결정 사항 1~3 확정
- [ ] 이번 달 SerpApi 잔여 사용량 확인 (결정 3에서 (b) 선택 시)
