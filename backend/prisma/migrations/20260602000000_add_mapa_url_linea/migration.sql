-- Agregar URL del mapa de Google Maps a cada línea
ALTER TABLE "linea" ADD COLUMN "mapa_url" VARCHAR(500);
