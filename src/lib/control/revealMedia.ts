import film from "@/assets/cup-reveal-film.mp4.asset.json";
import still from "@/assets/cup-reveal-still.jpg.asset.json";
import previewFilm from "@/assets/cup-reveal-preview.mp4";
import previewStill from "@/assets/cup-reveal-preview.jpg";

// Local preview does not proxy Assets, so use smaller generated copies there.
export const revealFilm = import.meta.env.DEV ? previewFilm : film.url;
export const revealStill = import.meta.env.DEV ? previewStill : still.url;
