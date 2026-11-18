'use client';

import Image from 'next/image';
import { useState } from 'react';
import { IconEye, IconPlay, IconX } from './icons';

interface MediaItem {
  id: string;
  url: string;
  thumbUrl?: string | undefined;
  title?: string | undefined;
  isVideo?: boolean | undefined;
}

interface ImageGalleryProps {
  mediaAssets?: MediaItem[] | undefined;
  title: string;
}

function GalleryImageItem({
  src,
  alt,
  priority,
  sizes,
  className,
}: {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const [currentSrc, setCurrentSrc] = useState(src);

  return (
    <Image
      src={currentSrc}
      alt={alt}
      fill
      {...(priority ? { priority: true } : {})}
      {...(sizes ? { sizes } : {})}
      {...(className ? { className } : {})}
      onError={() => setCurrentSrc('/images/placeholder.svg')}
    />
  );
}

export function ImageGallery({ mediaAssets, title }: ImageGalleryProps) {
  const [activeModalIndex, setActiveModalIndex] = useState<number | null>(null);

  // Fallback nếu chưa có ảnh
  const assets: MediaItem[] =
    mediaAssets && mediaAssets.length > 0
      ? mediaAssets
      : [
          {
            id: 'm-default-1',
            url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
            title: 'Phòng thực tế góc nhìn chính',
          },
          {
            id: 'm-default-2',
            url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
            title: 'Gác lửng và bàn học',
          },
          {
            id: 'm-default-3',
            url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
            title: 'Nhà vệ sinh sạch sẽ',
          },
        ];

  const primaryImage = assets[0];
  const sideImages = assets.slice(1, 3);

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          {/* Ảnh chính lớn (chiếm 2 cột trên desktop) */}
          <div
            className="group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-xl bg-ink-100 sm:col-span-2 sm:aspect-[16/11]"
            onClick={() => setActiveModalIndex(0)}
          >
            {primaryImage && (
              <GalleryImageItem
                src={primaryImage.url}
                alt={primaryImage.title ?? title}
                priority
                sizes="(max-width: 768px) 100vw, 66vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-black/10 transition group-hover:bg-black/0" />
            <div className="absolute bottom-3 left-3 rounded-md bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
              Ảnh thực tế khảo sát ✓
            </div>
          </div>

          {/* 2 Ảnh phụ bên phải */}
          <div className="hidden flex-col gap-2 sm:flex sm:gap-3">
            {sideImages.map((img, idx) => (
              <div
                key={img.id}
                className="group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-xl bg-ink-100 sm:aspect-[16/11]"
                onClick={() => setActiveModalIndex(idx + 1)}
              >
                <GalleryImageItem
                  src={img.url}
                  alt={img.title ?? `${title} - ảnh ${idx + 2}`}
                  sizes="33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/15 transition group-hover:bg-black/0" />
                {img.isVideo && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-600/90 text-white shadow-lg">
                      <IconPlay className="h-5 w-5 ml-0.5" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Nút Xem tất cả ảnh */}
        <button
          type="button"
          onClick={() => setActiveModalIndex(0)}
          className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white/95 px-3.5 py-2 text-xs font-bold text-ink-900 shadow-md backdrop-blur-md transition hover:bg-white sm:text-sm"
        >
          <IconEye className="h-4 w-4" />
          <span>Xem tất cả {assets.length} ảnh</span>
        </button>
      </div>

      {/* Lightbox Modal phóng to ảnh */}
      {activeModalIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm">
          {/* Nút đóng */}
          <button
            type="button"
            onClick={() => setActiveModalIndex(null)}
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/20 text-white transition hover:bg-white/40"
            aria-label="Đóng xem ảnh"
          >
            <IconX className="h-6 w-6" />
          </button>

          {/* Vùng xem ảnh */}
          <div className="relative max-h-[85vh] max-w-4xl overflow-hidden rounded-2xl">
            {assets[activeModalIndex] && (
              <div className="relative aspect-[16/10] w-[80vw] max-w-4xl sm:aspect-[16/9]">
                <Image
                  src={assets[activeModalIndex].url}
                  alt={assets[activeModalIndex].title ?? title}
                  fill
                  className="object-contain"
                />
              </div>
            )}
            <div className="mt-3 text-center text-sm font-medium text-white/80">
              {assets[activeModalIndex]?.title ?? title} ({activeModalIndex + 1}/{assets.length})
            </div>
          </div>

          {/* Nút chuyển ảnh trước / sau */}
          {assets.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveModalIndex(
                    (activeModalIndex - 1 + assets.length) % assets.length,
                  )
                }
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-3 text-white transition hover:bg-white/40"
                aria-label="Ảnh trước"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveModalIndex((activeModalIndex + 1) % assets.length)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-3 text-white transition hover:bg-white/40"
                aria-label="Ảnh kế tiếp"
              >
                ›
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
