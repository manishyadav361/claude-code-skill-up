import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { joinClasses } from "../lib.ts";
import { Icon } from "./Icon.tsx";

const DOTS = 5;
/** Pixels per millisecond. Faster than this counts as a flick. */
const FLICK_SPEED = 0.35;
/** How much of the width a slow drag must cover to change photo. */
const DRAG_SHARE = 0.3;
/** Past the first or last photo, a drag moves only this much of the way. */
const END_RESISTANCE = 0.35;
const NUDGE = 24;

export interface PhotoCarouselProps extends ComponentPropsWithoutRef<"section"> {
  /** Names the whole set for screen readers. */
  label: string;
  count: number;
  /** An image with alt text, so each app can use its own loader. Asked for only when nearly in view. */
  renderPhoto: (index: number) => ReactNode;
  /** One small button, shown at the bottom right. */
  children?: ReactNode;
}

interface Drag {
  startX: number;
  /** Where the photo already was, when someone catches it mid-bounce. */
  offset: number;
  lastX: number;
  lastTime: number;
  speed: number;
  width: number;
}

export function PhotoCarousel({
  label,
  count,
  renderPhoto,
  children,
  className,
  style,
  ...rest
}: PhotoCarouselProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const drag = useRef<Drag>(null);
  const [chosen, setChosen] = useState(0);
  // The browser's own lazy loading would fetch every photo at once on a phone.
  const [furthest, setFurthest] = useState(1);
  const last = count - 1;
  const current = Math.max(0, Math.min(chosen, last));
  const firstDot = Math.max(0, Math.min(last - DOTS + 1, current - Math.floor(DOTS / 2)));
  const hasControls = count > 1;
  const indexes = Array.from({ length: count }, (_, index) => index);

  // Dragging writes to the page directly, so React doesn't redraw for every movement.
  function follow(offset: number): void {
    root.current?.toggleAttribute("data-dragging", true);
    root.current?.style.setProperty("--drag", `${offset}px`);
  }
  function settle(): void {
    root.current?.toggleAttribute("data-dragging", false);
    root.current?.style.setProperty("--drag", "0px");
  }

  function show(index: number): void {
    setChosen(index);
    setFurthest(Math.max(furthest, index + 1));
  }

  function goTo(index: number): void {
    if (index >= 0 && index <= last) {
      show(index);
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    follow(index < 0 ? NUDGE : -NUDGE);
    root.current?.getBoundingClientRect(); // Applies the nudge before it springs back.
    settle();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>): void {
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!step || !hasControls || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    goTo(current + step);
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>): void {
    const isControl = event.target instanceof Element && event.target.closest("button, a");
    if (!hasControls || !event.isPrimary || event.button !== 0 || isControl) return;
    const box = event.currentTarget.getBoundingClientRect();
    const slide = event.currentTarget.querySelector(".ty-carousel__slide:not([inert])");
    const offset = (slide?.getBoundingClientRect().left ?? box.left) - box.left;
    drag.current = {
      startX: event.clientX,
      offset,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      speed: 0,
      width: box.width,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    follow(offset);
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>): void {
    const now = drag.current;
    if (!now || !event.isPrimary) return;
    const time = event.timeStamp - now.lastTime;
    if (time > 0) {
      now.speed = 0.7 * ((event.clientX - now.lastX) / time) + 0.3 * now.speed;
      now.lastX = event.clientX;
      now.lastTime = event.timeStamp;
    }
    const offset = now.offset + event.clientX - now.startX;
    const isPastEnd = (offset > 0 && current === 0) || (offset < 0 && current === last);
    follow(isPastEnd ? offset * END_RESISTANCE : offset);
  }

  function handlePointerEnd(event: PointerEvent<HTMLElement>): void {
    const now = drag.current;
    if (!now || !event.isPrimary) return;
    drag.current = null;
    settle();
    // The browser cancels a drag when it turns out to be a scroll.
    if (event.type === "pointercancel") return;
    const moved = event.clientX - now.startX;
    const hasPaused = event.timeStamp - now.lastTime > 80;
    const isFlick = !hasPaused && Math.abs(now.speed) > FLICK_SPEED;
    if (!isFlick && Math.abs(moved) < now.width * DRAG_SHARE) return;
    const step = -Math.sign(isFlick ? now.speed : moved);
    show(Math.max(0, Math.min(last, current + step)));
  }

  return (
    <section
      {...rest}
      ref={root}
      className={joinClasses("ty-carousel", !hasControls && "ty-carousel--single", className)}
      style={{ "--at": current, "--first": firstDot, "--count": count, ...style } as CSSProperties}
      aria-roledescription={hasControls ? "carousel" : undefined}
      aria-label={label}
      tabIndex={hasControls ? 0 : undefined}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <div className="ty-carousel__track">
        {indexes.map((index) => (
          <div key={index} className="ty-carousel__slide" inert={index !== current}>
            {index <= furthest && renderPhoto(index)}
          </div>
        ))}
      </div>
      {hasControls && (
        <>
          <button
            type="button"
            className="ty-carousel__arrow ty-carousel__arrow--previous"
            aria-label="Previous photo"
            aria-disabled={current === 0}
            onClick={() => goTo(current - 1)}
          >
            <Icon name="left" />
          </button>
          <button
            type="button"
            className="ty-carousel__arrow ty-carousel__arrow--next"
            aria-label="Next photo"
            aria-disabled={current === last}
            onClick={() => goTo(current + 1)}
          >
            <Icon name="right" />
          </button>
          <div className="ty-carousel__dots">
            <div className="ty-carousel__window">
              <div className="ty-carousel__strip">
                {indexes.map((index) => {
                  const place = index - firstDot;
                  const hasMore =
                    (place === 0 && index > 0) || (place === DOTS - 1 && index < last);
                  return (
                    <button
                      key={index}
                      type="button"
                      className="ty-carousel__dot"
                      aria-label={`Show photo ${index + 1}`}
                      aria-current={index === current}
                      data-edge={hasMore && index !== current ? "" : undefined}
                      tabIndex={place < 0 || place >= DOTS ? -1 : 0}
                      onClick={() => goTo(index)}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
      {children && <div className="ty-carousel__action">{children}</div>}
      {hasControls && (
        <p className="ty-carousel__status" aria-live="polite">
          Photo {current + 1} of {count}
        </p>
      )}
    </section>
  );
}
