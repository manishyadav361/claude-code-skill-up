"use client";

import type { Photo } from "@tarry/api-client";
import { Button } from "@tarry/ui";
import Image from "next/image";
import type { ReactElement, RefObject } from "react";

interface AllPhotosDialogProps {
  ref: RefObject<HTMLDialogElement | null>;
  photos: Photo[];
}

export function AllPhotosDialog({ ref, photos }: AllPhotosDialogProps): ReactElement {
  return (
    <dialog
      ref={ref}
      aria-label="All photos"
      className="m-auto max-h-[92dvh] w-[min(56rem,94vw)] overflow-y-auto rounded-lg bg-surface-raised p-4 text-text-primary backdrop:bg-black/70"
    >
      <div className="sticky top-0 z-10 mb-3 flex justify-end">
        <Button variant="secondary" size="sm" onClick={() => ref.current?.close()}>
          Close
        </Button>
      </div>
      <ul className="space-y-4">
        {photos.map((photo) => (
          <li key={photo.url}>
            <Image
              className="h-auto w-full rounded-md"
              src={photo.url}
              alt={photo.alt}
              width={1200}
              height={800}
              sizes="(min-width: 896px) 864px, 94vw"
            />
          </li>
        ))}
      </ul>
    </dialog>
  );
}
