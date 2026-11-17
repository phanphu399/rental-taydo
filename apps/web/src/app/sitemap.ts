import type { MetadataRoute } from 'next';
import { SAMPLE_LANDMARKS, SAMPLE_LISTINGS } from '@/lib/api';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env['NEXT_PUBLIC_SITE_URL'] ?? 'https://taydorental.vn';

  // Các trang tĩnh
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${siteUrl}/phong-tro`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/ky-gui`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];

  // Các trang điểm mốc trường ĐH
  const landmarkRoutes: MetadataRoute.Sitemap = SAMPLE_LANDMARKS.map((lm) => ({
    url: `${siteUrl}/dia-diem/${lm.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // Các trang tin đăng chi tiết
  const listingRoutes: MetadataRoute.Sitemap = SAMPLE_LISTINGS.map((listing) => ({
    url: `${siteUrl}/phong-tro/${listing.slug}`,
    lastModified: listing.publishedAt ? new Date(listing.publishedAt) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...landmarkRoutes, ...listingRoutes];
}
