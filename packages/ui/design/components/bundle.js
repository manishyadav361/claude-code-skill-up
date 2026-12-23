/* @ds-bundle: {"format":4,"namespace":"Tarry","components":[{"name":"Button"},{"name":"FilterButton"},{"name":"Field"},{"name":"SearchBar"},{"name":"StayCard"},{"name":"MapPin"},{"name":"PriceSummary"},{"name":"StatusLabel"},{"name":"Notice"},{"name":"Rating"},{"name":"Icon"},{"name":"PhotoCarousel"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(" "); }
  var ICONS = {"search": "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5", "pin": "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.800 12 21 12 21zM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z", "calendar": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", "guests": "M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2.500 20c.5-3.500 3-5 6.500-5s6 1.500 6.500 5M16 5.300a3.500 3.500 0 0 1 0 6.400M18 15.300c2 .7 3.200 2.200 3.500 4.700", "bookmark": "M6 4h12v16.500l-6-4.500-6 4.500z", "wifi": "M3 9.500a13 13 0 0 1 18 0M6 13a8.500 8.500 0 0 1 12 0M9 16.400a4.300 4.300 0 0 1 6 0M12 19.800h.01", "offline": "M3 3l18 18M6 13a8.500 8.500 0 0 1 4-2.300M3 9.500a13 13 0 0 1 4.500-2.900M12 6a13 13 0 0 1 9 3.500M15.500 11.300c.9.400 1.800 1 2.500 1.700M9 16.400a4.300 4.300 0 0 1 6 0M12 19.800h.01", "pet": "M12 12c-2.500 0-5 2.500-5 5 0 1.700 1.200 2.500 2.500 2.500 1 0 1.600-.5 2.500-.5s1.500.5 2.500.5c1.300 0 2.500-.8 2.500-2.500 0-2.500-2.500-5-5-5zM5 10.500v.01M9 6v.01M15 6v.01M19 10.500v.01", "food": "M7 3v18M4.500 3v5a2.500 2.500 0 0 0 5 0V3M17 21v-7h-2.500V7c0-2.500 1-4 2.500-4z", "water": "M3 8c1.500-1.300 3-1.300 4.500 0s3 1.300 4.500 0 3-1.300 4.500 0 3 1.300 4.500 0M3 13c1.500-1.300 3-1.300 4.500 0s3 1.300 4.500 0 3-1.300 4.500 0 3 1.300 4.500 0M3 18c1.500-1.300 3-1.300 4.500 0s3 1.300 4.500 0 3-1.300 4.500 0 3 1.300 4.500 0", "parking": "M5 4h14v16H5zM10 16.500V8h2.800a2.500 2.500 0 0 1 0 5H10", "cool": "M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9", "desk": "M5 5h14v10H5zM2.500 19h19", "key": "M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12l8.500-8.500M16 7l3 3", "chat": "M4 5h16v11H11l-5 4v-4H4z", "home": "M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z", "filter": "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800v4.400M9 14.800v4.400", "down": "M6 9l6 6 6-6", "left": "M15 5l-7 7 7 7", "right": "M9 5l7 7-7 7", "plus": "M12 5v14M5 12h14", "minus": "M5 12h14", "check": "M5 12.500l4.500 4.500L19 7.500", "close": "M6 6l12 12M18 6L6 18", "phone": "M6 3h3l1.500 5-2 1.500a12 12 0 0 0 6 6l1.500-2 5 1.500v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z", "route": "M4 11l16-7-7 16-2-7z", "share": "M12 15V3.500M8 7l4-3.500L16 7M6 11H5v9.500h14V11h-1", "download": "M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14", "sort": "M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3", "bed": "M3 19v-6h18v6M5 13V6h14v7M3 17h18", "bath": "M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM7 12V6a2 2 0 0 1 4 0", "photos": "M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17", "more": "M5 12h.01M12 12h.01M19 12h.01", "expand": "M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7", "clock": "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.500l3 2"};
  var STAR = "M12 3.200l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 17l-5.400 2.900 1.100-6.100-4.500-4.200 6.100-.8z";

  function Icon(p) {
    return h("svg", { viewBox: "0 0 24 24", width: p.size || 20, height: p.size || 20, fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", className: "ty-icon", "aria-hidden": p.label ? undefined : true, role: p.label ? "img" : undefined, "aria-label": p.label }, h("path", { d: ICONS[p.name] || "" }));
  }
  function Button(p) {
    var cls = cx("ty-button", "ty-button--" + (p.variant || "primary"), p.wide && "ty-button--wide", p.size === "sm" && "ty-button--sm");
    var kids = [p.icon && h(Icon, { key: "i", name: p.icon, size: 18 }), h("span", { key: "t" }, p.children)];
    if (p.href) return h("a", { className: cls, href: p.href }, kids);
    return h("button", { type: p.type || "button", className: cls, disabled: p.disabled, onClick: p.onClick }, kids);
  }
  /* A filter that is on, or one that opens a menu. */
  function FilterButton(p) {
    return h("button", { type: "button", className: "ty-filter", "aria-pressed": p.menu ? undefined : Boolean(p.selected), "aria-haspopup": p.menu ? "dialog" : undefined, "data-on": p.selected ? "" : undefined, onClick: p.onClick },
      p.icon && h(Icon, { name: p.icon, size: 18 }), h("span", null, p.children), p.menu && h(Icon, { name: "down", size: 16 }));
  }
  var fieldCount = 0;
  function Field(p) {
    var id = React.useState(function () { fieldCount += 1; return "ty-field-" + fieldCount; })[0];
    var note = p.error || p.hint;
    var common = { id: id, className: "ty-field__input", placeholder: p.placeholder, defaultValue: p.defaultValue, "aria-invalid": p.error ? true : undefined, "aria-describedby": note ? id + "-note" : undefined };
    return h("div", { className: cx("ty-field", p.error && "ty-field--error") },
      h("label", { htmlFor: id }, p.label),
      p.multiline ? h("textarea", Object.assign({ rows: p.rows || 4 }, common)) : h("input", Object.assign({ type: p.type || "text" }, common)),
      note && h("p", { id: id + "-note", className: "ty-field__note" }, note));
  }
  function SearchBar(p) {
    function part(label, value, icon) {
      return h("button", { type: "button", className: "ty-search__part" }, h(Icon, { name: icon, size: 20 }), h("span", null, h("small", null, label), h("b", null, value)));
    }
    return h("div", { className: cx("ty-search", p.compact && "ty-search--compact"), role: "search" },
      part("Where", p.where, "pin"), part("Dates", p.dates, "calendar"), part("Guests", p.guests, "guests"),
      p.compact ? h("a", { className: "ty-button ty-button--primary", href: p.href, "aria-label": p.action || "Search" }, h(Icon, { name: "search" })) : h(Button, { href: p.href, icon: "search" }, p.action || "Search"));
  }
  function Rating(p) {
    return h("span", { className: "ty-rating", "aria-label": p.value + " out of 5" + (p.count ? ", " + p.count + " reviews" : "") },
      h("svg", { viewBox: "0 0 24 24", width: 14, height: 14, fill: "currentColor", "aria-hidden": true }, h("path", { d: STAR })), h("b", null, p.value), p.count && h("span", null, "(" + p.count + ")"));
  }
  /* facts: short phrases separated by ";" */
  function StayCard(p) {
    var row = p.layout === "row";
    var facts = String(p.facts || "").split(";").filter(Boolean);
    return h("article", { className: cx("ty-stay", row && "ty-stay--row", p.active && "ty-stay--active") },
      h("div", { className: "ty-stay__picture" }, h("img", { src: p.photo, alt: p.photoAlt || p.title, loading: "lazy" }),
        h("button", { type: "button", className: "ty-stay__save", "aria-pressed": Boolean(p.saved), "aria-label": (p.saved ? "Remove from saved: " : "Save: ") + p.title },
          h("svg", { viewBox: "0 0 24 24", width: 18, height: 18, "aria-hidden": true }, h("path", { d: ICONS.bookmark, fill: p.saved ? "currentColor" : "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinejoin: "round" })))),
      h("div", { className: "ty-stay__body" },
        h("div", { className: "ty-stay__top" }, h("h3", null, h("a", { href: p.href || "#" }, p.title)), p.rating && h(Rating, { value: p.rating, count: p.reviews })),
        h("p", { className: "ty-stay__place" }, p.place),
        facts.length > 0 && h("p", { className: "ty-stay__facts" }, facts.join(", ")),
        p.reason && h("p", { className: "ty-stay__reason" }, p.reason),
        h("div", { className: "ty-stay__end" },
          h("p", { className: "ty-stay__price" }, h("b", null, p.price), " ", p.priceNote),
          p.perk && h("p", { className: "ty-stay__perk" }, p.perk))));
  }
  /* x and y are percentages of the map. A pin without a price is a small dot. */
  function MapPin(p) {
    return h("button", { type: "button", className: cx("ty-pin", !p.price && "ty-pin--dot", p.selected && "ty-pin--on"), style: { left: p.x + "%", top: p.y + "%" }, "aria-pressed": Boolean(p.selected), "aria-label": p.label || p.price }, p.price && h("span", null, p.price));
  }
  /* lines: "Label|Amount" separated by ";" */
  function PriceSummary(p) {
    var lines = String(p.lines || "").split(";").filter(Boolean).map(function (l) { return l.split("|"); });
    return h("dl", { className: "ty-price" },
      lines.map(function (l, i) { return h("div", { key: i }, h("dt", null, l[0]), h("dd", null, l[1])); }),
      h("div", { className: "ty-price__total" }, h("dt", null, p.totalLabel || "Total"), h("dd", null, p.total)));
  }
  function StatusLabel(p) { return h("span", { className: "ty-status ty-status--" + (p.tone || "neutral") }, p.children); }
  function Notice(p) {
    return h("div", { className: cx("ty-notice", "ty-notice--" + (p.tone || "info")), role: "status" }, h(Icon, { name: p.icon || "check", size: 20 }), h("div", null, h("strong", null, p.title), p.children && h("span", null, p.children)));
  }
  /* photos: "source|description" separated by ";" */
  function PhotoCarousel(p) {
    var photos = String(p.photos || "").split(";").filter(Boolean).map(function (l) { return l.split("|"); });
    var last = photos.length - 1;
    var root = React.useRef(null), drag = React.useRef(null);
    var pair = React.useState(Math.min(p.start || 0, last)), at = pair[0], setAt = pair[1];
    var first = Math.max(0, Math.min(last - 4, at - 2));
    function shift(px) { root.current.style.setProperty("--drag", px + "px"); }
    function hold(on) { root.current.toggleAttribute("data-dragging", on); }
    function go(to) {
      if (to >= 0 && to <= last) return setAt(to);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      hold(true); shift(to < 0 ? 24 : -24); root.current.offsetWidth; hold(false); shift(0);
    }
    function down(e) {
      if (last < 1 || e.button || e.target.closest("button,a")) return;
      var track = root.current.firstChild, box = root.current.getBoundingClientRect();
      var from = track.getBoundingClientRect().left - box.left + at * (box.width + 8);
      drag.current = { x: e.clientX, from: from, seen: e.clientX, time: e.timeStamp, speed: 0, width: box.width };
      hold(true); shift(from); root.current.setPointerCapture(e.pointerId);
    }
    function move(e) {
      var d = drag.current; if (!d) return;
      var px = d.from + e.clientX - d.x, end = (px > 0 && at === 0) || (px < 0 && at === last);
      if (e.timeStamp > d.time) { d.speed = 0.7 * (e.clientX - d.seen) / (e.timeStamp - d.time) + 0.3 * d.speed; d.seen = e.clientX; d.time = e.timeStamp; }
      shift(end ? px * 0.35 : px);
    }
    function up(e) {
      var d = drag.current; if (!d) return;
      drag.current = null; hold(false); shift(0);
      var moved = e.clientX - d.x, speed = e.timeStamp - d.time < 80 ? d.speed : 0;
      var push = Math.abs(speed) > 0.35 ? speed : Math.abs(moved) > d.width * 0.3 ? moved : 0;
      if (e.type === "pointerup" && push) setAt(Math.max(0, Math.min(last, at - Math.sign(push))));
    }
    function key(e) { var by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by && last > 0) { e.preventDefault(); go(at + by); } }
    function arrow(side, name, icon, to) {
      return h("button", { type: "button", className: "ty-carousel__arrow ty-carousel__arrow--" + side, "aria-label": name, "aria-disabled": to < 0 || to > last, onClick: function () { go(to); } }, h(Icon, { name: icon, size: 20 }));
    }
    return h("section", { ref: root, className: cx("ty-carousel", last < 1 && "ty-carousel--single"), style: Object.assign({ "--at": at, "--first": first, "--count": photos.length }, p.style), "aria-roledescription": "carousel", "aria-label": p.label, tabIndex: last > 0 ? 0 : undefined, onKeyDown: key, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up },
      h("div", { className: "ty-carousel__track" }, photos.map(function (l, i) { return h("div", { key: i, className: "ty-carousel__slide", inert: i === at ? undefined : "" }, h("img", { src: l[0], alt: l[1] || "", draggable: false })); })),
      last > 0 && arrow("previous", "Previous photo", "left", at - 1),
      last > 0 && arrow("next", "Next photo", "right", at + 1),
      last > 0 && h("div", { className: "ty-carousel__dots" }, h("div", { className: "ty-carousel__window" }, h("div", { className: "ty-carousel__strip" }, photos.map(function (l, i) {
        var edge = (i === first && first > 0) || (i === first + 4 && first + 4 < last);
        return h("button", { key: i, type: "button", className: "ty-carousel__dot", "aria-label": "Show photo " + (i + 1), "aria-current": i === at, "data-edge": edge && i !== at ? "" : undefined, tabIndex: i < first || i > first + 4 ? -1 : undefined, onClick: function () { go(i); } });
      })))),
      p.children && h("div", { className: "ty-carousel__action" }, p.children),
      last > 0 && h("p", { className: "ty-carousel__status", "aria-live": "polite" }, "Photo " + (at + 1) + " of " + photos.length));
  }
  window.Tarry = { Button: Button, FilterButton: FilterButton, Field: Field, SearchBar: SearchBar, StayCard: StayCard, MapPin: MapPin, PriceSummary: PriceSummary, StatusLabel: StatusLabel, Notice: Notice, Rating: Rating, Icon: Icon, PhotoCarousel: PhotoCarousel };
})();
