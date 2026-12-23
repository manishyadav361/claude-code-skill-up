import type { LayerSpecification, Map as MapLibre, MapOptions } from "maplibre-gl";

/** Free and keyless. The credit line MapLibre adds is a licence condition, so it must stay. */
const STYLE_URL = "https://tiles.openfreemap.org/styles/bright";

const LAND = "#f1f2ef";
const WATER = "#b5d5e8";
const ROAD = "#ffffff";
const ROAD_EDGE = "#d3d7dc";

/** Quietens the base map so prices stand out. */
function calm(map: MapLibre): void {
  for (const { id, type } of map.getStyle().layers as LayerSpecification[]) {
    if (type === "background") map.setPaintProperty(id, "background-color", LAND);
    else if (type === "fill" && id.startsWith("water"))
      map.setPaintProperty(id, "fill-color", WATER);
    else if (type === "line" && id.startsWith("waterway"))
      map.setPaintProperty(id, "line-color", WATER);
    else if (type === "line" && /highway|tunnel|bridge/.test(id) && !id.includes("railway")) {
      map.setPaintProperty(id, "line-color", id.includes("casing") ? ROAD_EDGE : ROAD);
    } else if (/^(poi|boundary|ferry)/.test(id)) map.setLayoutProperty(id, "visibility", "none");
  }
}

/** Loads the map library only when a map is about to show. */
export async function createMap(
  container: HTMLElement,
  options: Omit<MapOptions, "container" | "style">,
): Promise<MapLibre> {
  const { Map: MapView, setWorkerUrl } = await import("maplibre-gl");
  // The library can't find its worker file once bundled, so we point to our own copy of it.
  setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
  const map = new MapView({
    container,
    style: STYLE_URL,
    dragRotate: false,
    pitchWithRotate: false,
    ...options,
  });
  map.touchZoomRotate.disableRotation();
  map.once("styledata", () => calm(map));
  return map;
}
