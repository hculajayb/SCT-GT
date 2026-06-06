-- Coordenadas GPS para posicionar buses en el mapa en tiempo real
ALTER TABLE "estacion" ADD COLUMN "latitud" DOUBLE PRECISION;
ALTER TABLE "estacion" ADD COLUMN "longitud" DOUBLE PRECISION;
