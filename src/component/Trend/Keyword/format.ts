// 2026.12.07 트렌드 키워드 페이지 공용 숫자·가격 포맷

export const formatCount = (value: number) => value.toLocaleString('ko-KR');

export const formatWon = (value: number) =>
  `${value.toLocaleString('ko-KR')}원`;

export const formatDate = (iso: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};
