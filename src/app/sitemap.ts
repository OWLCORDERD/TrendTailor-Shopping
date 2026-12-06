import { MetadataRoute } from "next";
import { getNoticeList } from "@/feature/notice/notice.service";
import { getTrendKeywordSlugs } from "@/feature/trend/services/trend-keyword.service";

// 2026.10.18: 새 공지사항이 반영되도록 1시간마다 재생성
export const revalidate = 3600;

const publicURL: string = "https://trendtailor-store.vercel.app";

const Sitemap = async (): Promise<MetadataRoute.Sitemap> => {
  const [posts, trendSlugs] = await Promise.all([
    getNoticeList(),
    // 2026.12.07 트렌드 키워드 상세 페이지 (조회 실패 시 사이트맵 전체가 깨지지 않도록 빈 배열)
    getTrendKeywordSlugs().catch(() => [] as string[]),
  ]);

  const postUrls: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${publicURL}/notice/${post.id}`,
    lastModified: post.isoDate,
  }));

  const trendUrls: MetadataRoute.Sitemap = trendSlugs.map((slug) => ({
    url: `${publicURL}/trend/${encodeURIComponent(slug)}`,
    lastModified: new Date(),
  }));

  return [
    {
      url: publicURL,
      lastModified: new Date(),
    },
    {
      url: `${publicURL}/notice`,
      lastModified: new Date(),
    },
    {
      url: `${publicURL}/shop`,
      lastModified: new Date(),
    },
    {
      url: `${publicURL}/about`,
      lastModified: new Date(),
    },
    {
      url: `${publicURL}/trend`,
      lastModified: new Date(),
    },
    {
      url: `${publicURL}/trendly`,
      lastModified: new Date(),
    },
    ...trendUrls,
    ...postUrls,
  ];
};

export default Sitemap;
