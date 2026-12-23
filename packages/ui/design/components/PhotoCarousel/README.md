# PhotoCarousel

Moves through one home's photos without leaving the page. Use it at the top of a home, not in search results or lists.

- **Moving:** drag, swipe, arrows, dots or the arrow keys. A quick flick moves one photo. It settles with `spring-ease` over `spring-time`.
- **Ends:** a small bounce back. It never loops and never plays by itself.
- **Arrows** show when the carousel is at least 600px wide. Below that, people swipe or use the dots.
- **Dots:** five at most. With more photos the row slides, and a smaller dot means there are more that way.
- **One photo:** no arrows, dots or dragging.
- **Over photos,** controls sit on `surface-raised`, so they stay readable on any picture. Never put bare white dots on a photo.
- **Children:** one small secondary button, such as "All 6 photos".
- **Always give** a label for the whole set and a description for each photo. Photos out of view can't take focus.
- **Reduced motion:** photos change at once.
