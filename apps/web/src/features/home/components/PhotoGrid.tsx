"use client";

import type { Photo } from "@tarry/api-client";
import { Button } from "@tarry/ui";
import Image from "next/image";
import { type ReactElement, useRef } from "react";
import { AllPhotosDialog } from "./AllPhotosDialog.tsx";

interface PhotoGridProps {
  photos: Photo[];
}

/** One photo on a phone, up to five on a wide screen, and all of them in a dialog. */
export function PhotoGrid({ photos }: PhotoGridProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = photos.length >= 5 ? photos.slice(0, 5) : photos.slice(0, 1);
  return (
    <div className="relative">
      <div
        className={`grid h-64 gap-2 overflow-hidden rounded-lg md:h-[400px] ${
          shown.length === 5 ? "md:grid-cols-4 md:grid-rows-2" : ""
        }`}
      >
        {shown.map((photo, index) => (
          <div
            key={photo.url}
            className={`relative bg-surface-sunken ${
              index === 0 ? "md:col-span-2 md:row-span-2" : "max-md:hidden"
            } ${shown.length === 1 ? "md:col-span-full" : ""}`}
          >
            <Image
              fill
              className="object-cover"
              src={photo.url}
              alt={photo.alt}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : undefined}
              sizes={index === 0 ? "(min-width: 768px) 50vw, 100vw" : "25vw"}
            />
          </div>
        ))}
      </div>
      {photos.length > 1 && (
        <Button
          variant="secondary"
          size="sm"
          icon="photos"
          className="absolute right-3 bottom-3"
          onClick={() => dialog.current?.showModal()}
        >
          All {photos.length} photos
        </Button>
      )}
      <AllPhotosDialog ref={dialog} photos={photos} />
    </div>
  );
}
