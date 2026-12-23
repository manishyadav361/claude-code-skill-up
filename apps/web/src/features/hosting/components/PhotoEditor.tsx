"use client";

import type { HostHome, Photo } from "@tarry/api-client";
import { Icon } from "@tarry/ui";
import Image from "next/image";
import { type ReactElement, useOptimistic, useRef, useState, useTransition } from "react";
import { savePhotos, uploadPhoto } from "../actions.ts";
import { moveItem } from "../move-item.ts";
import { resizePhoto } from "../resize-photo.ts";

interface PhotoEditorProps {
  home: Pick<HostHome, "id" | "photos">;
}

const TOOL =
  "grid size-9 cursor-pointer place-items-center rounded-md hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-40";

/** Photos save as soon as they change. Dragging has buttons beside it that do the same. */
export function PhotoEditor({ home }: PhotoEditorProps): ReactElement {
  const [photos, showPhotos] = useOptimistic(home.photos);
  const [isPending, startTransition] = useTransition();
  const [problem, setProblem] = useState<string>();
  const [progress, setProgress] = useState("");
  const dragged = useRef<number>(undefined);

  function save(next: Photo[], removed: string[] = []): void {
    setProblem(undefined);
    startTransition(async () => {
      showPhotos(next);
      const result = await savePhotos(home.id, { photos: next, removed });
      startTransition(() => setProblem(result.problem));
    });
  }

  function handleFiles(files: File[]): void {
    setProblem(undefined);
    startTransition(async () => {
      let failure: string | undefined;
      for (const [index, file] of files.entries()) {
        setProgress(`Adding ${index + 1} of ${files.length}…`);
        const form = new FormData();
        try {
          form.set("photo", await resizePhoto(file));
        } catch {
          failure = `We can't read ${file.name}. Try a JPEG, PNG or WebP.`;
          continue;
        }
        failure = (await uploadPhoto(home.id, form)).problem ?? failure;
      }
      startTransition(() => {
        setProgress("");
        setProblem(failure);
      });
    });
  }

  return (
    <section aria-labelledby="photos-title" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="photos-title" className="heading-md">
          Photos
        </h2>
        <p className="caption text-text-secondary">Drag to reorder. The first is your cover.</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {photos.map((photo, index) => (
          <li
            key={photo.url}
            draggable={!isPending}
            className="overflow-hidden rounded-lg border border-border-subtle"
            onDragStart={() => {
              dragged.current = index;
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const from = dragged.current;
              dragged.current = undefined;
              if (from !== undefined && from !== index) save(moveItem(photos, from, index));
            }}
          >
            <div className="relative aspect-4/3">
              <Image
                fill
                src={photo.url}
                alt={photo.alt || `Photo ${index + 1}`}
                sizes="(min-width: 768px) 220px, 45vw"
                className="object-cover"
                draggable={false}
              />
              {index === 0 && (
                <span className="caption absolute top-2 left-2 rounded-sm bg-surface-raised px-2 py-0.5">
                  Cover
                </span>
              )}
            </div>
            <div className="flex justify-between px-1">
              <span className="flex">
                <button
                  type="button"
                  className={TOOL}
                  disabled={isPending || index === 0}
                  onClick={() => save(moveItem(photos, index, index - 1))}
                >
                  <Icon name="left" label={`Move photo ${index + 1} earlier`} />
                </button>
                <button
                  type="button"
                  className={TOOL}
                  disabled={isPending || index === photos.length - 1}
                  onClick={() => save(moveItem(photos, index, index + 1))}
                >
                  <Icon name="right" label={`Move photo ${index + 1} later`} />
                </button>
              </span>
              <button
                type="button"
                className={TOOL}
                disabled={isPending}
                onClick={() =>
                  save(
                    photos.filter(({ url }) => url !== photo.url),
                    [photo.url],
                  )
                }
              >
                <Icon name="close" label={`Remove photo ${index + 1}`} />
              </button>
            </div>
            <input
              key={photo.alt}
              type="text"
              maxLength={150}
              defaultValue={photo.alt}
              disabled={isPending}
              placeholder="What it shows"
              aria-label={`What photo ${index + 1} shows`}
              className="caption block min-h-10 w-full border-border-subtle border-t bg-transparent px-3 placeholder:text-text-secondary"
              onBlur={(event) => {
                const alt = event.target.value.trim();
                if (alt === photo.alt) return;
                save(photos.map((other) => (other.url === photo.url ? { ...other, alt } : other)));
              }}
            />
          </li>
        ))}
        <li>
          <label className="label grid h-full min-h-32 cursor-pointer place-content-center justify-items-center gap-2 rounded-lg border border-border-control border-dashed hover:bg-surface-sunken has-focus-visible:outline-2 has-focus-visible:outline-focus-ring">
            <Icon name="plus" />
            {progress || "Add photos"}
            <input
              type="file"
              multiple
              accept="image/*"
              className="sr-only"
              disabled={isPending}
              onChange={(event) => {
                handleFiles([...(event.target.files ?? [])]);
                event.target.value = "";
              }}
            />
          </label>
        </li>
      </ul>
      <p role="status" className="sr-only">
        {progress}
      </p>
      {problem && (
        <p className="label text-danger-text" role="alert">
          {problem}
        </p>
      )}
    </section>
  );
}
