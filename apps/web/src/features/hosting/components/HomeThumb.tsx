import type { Photo } from "@tarry/api-client";
import { Icon } from "@tarry/ui";
import Image from "next/image";
import type { ReactElement } from "react";

interface HomeThumbProps {
  photo: Photo | null;
  width: number;
  height: number;
  className?: string;
}

/** The home's name is always written beside it, so the picture itself is decorative. */
export function HomeThumb({ photo, width, height, className = "" }: HomeThumbProps): ReactElement {
  if (!photo) {
    return (
      <span
        className={`grid shrink-0 place-items-center bg-surface-sunken text-text-secondary ${className}`}
      >
        <Icon name="photos" />
      </span>
    );
  }
  return (
    <Image
      className={`shrink-0 object-cover ${className}`}
      src={photo.url}
      alt=""
      width={width}
      height={height}
    />
  );
}
