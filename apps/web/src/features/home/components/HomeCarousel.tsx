"use client";

import type { Photo } from "@tarry/api-client";
import { Button, PhotoCarousel } from "@tarry/ui";
import Image from "next/image";
import { type ReactElement, type ReactNode, useRef } from "react";
import { AllPhotosDialog } from "./AllPhotosDialog.tsx";

interface HomeCarouselProps {
  title: string;
  photos: Photo[];
}

/** Every photo of a home, one at a time. Shown when `enableImageCarousel` is on. */
export function HomeCarousel({ title, photos }: HomeCarouselProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);

  function renderPhoto(index: number): ReactNode {
    const photo = photos[index];
    if (!photo) return null;
    return (
      <Image
        fill
        src={photo.url}
        alt={photo.alt}
        draggable={false}
        loading="eager"
        fetchPriority={index === 0 ? "high" : "low"}
        sizes="(min-width: 1280px) 1232px, 100vw"
      />
    );
  }

  return (
    <>
      <PhotoCarousel label={`Photos of ${title}`} count={photos.length} renderPhoto={renderPhoto}>
        {photos.length > 1 && (
          <Button
            variant="secondary"
            size="sm"
            icon="photos"
            onClick={() => dialog.current?.showModal()}
          >
            All {photos.length} photos
          </Button>
        )}
      </PhotoCarousel>
      <AllPhotosDialog ref={dialog} photos={photos} />
    </>
  );
}
