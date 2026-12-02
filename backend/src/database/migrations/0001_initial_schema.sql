-- Quanto Vou Gastar? — esquema PostgreSQL para FUTURA sincronização em nuvem.
-- O MVP não usa banco remoto: todos os dados ficam no IndexedDB do dispositivo.
-- Espelha as entidades locais para permitir sincronização sem perda de informação.

CREATE TABLE app_user (
  id            UUID PRIMARY KEY,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE fuel_type (
  code          TEXT PRIMARY KEY,                -- gasolina_comum | gasolina_aditivada | etanol | diesel
  label         TEXT NOT NULL
);

INSERT INTO fuel_type (code, label) VALUES
  ('gasolina_comum', 'Gasolina comum'),
  ('gasolina_aditivada', 'Gasolina aditivada'),
  ('etanol', 'Etanol'),
  ('diesel', 'Diesel');

CREATE TABLE vehicle (
  id            UUID PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  name          TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
  brand         TEXT,
  model         TEXT,
  kind          TEXT NOT NULL CHECK (kind IN ('carro', 'moto', 'outro')),
  is_default    BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL,
  updated_at    TIMESTAMPTZ NOT NULL
);
CREATE UNIQUE INDEX vehicle_one_default_per_user ON vehicle(user_id) WHERE is_default;

-- Consumo por combustível (um veículo flex tem rendimentos diferentes por combustível).
CREATE TABLE vehicle_consumption (
  vehicle_id    UUID NOT NULL REFERENCES vehicle(id) ON DELETE CASCADE,
  fuel_type     TEXT NOT NULL REFERENCES fuel_type(code),
  city_kml      NUMERIC(6,2) CHECK (city_kml > 0),
  highway_kml   NUMERIC(6,2) CHECK (highway_kml > 0),
  average_kml   NUMERIC(6,2) CHECK (average_kml > 0),
  PRIMARY KEY (vehicle_id, fuel_type),
  CHECK (city_kml IS NOT NULL OR highway_kml IS NOT NULL OR average_kml IS NOT NULL)
);

-- Histórico de preços informados pelo usuário.
CREATE TABLE fuel_price (
  id            BIGSERIAL PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  fuel_type     TEXT NOT NULL REFERENCES fuel_type(code),
  price         NUMERIC(8,3) NOT NULL CHECK (price > 0),
  informed_at   TIMESTAMPTZ NOT NULL
);
CREATE INDEX fuel_price_latest ON fuel_price(user_id, fuel_type, informed_at DESC);

CREATE TABLE trip (
  id                UUID PRIMARY KEY,
  user_id           UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  created_at        TIMESTAMPTZ NOT NULL,
  origin_label      TEXT NOT NULL,
  origin_lat        DOUBLE PRECISION NOT NULL CHECK (origin_lat BETWEEN -90 AND 90),
  origin_lng        DOUBLE PRECISION NOT NULL CHECK (origin_lng BETWEEN -180 AND 180),
  destination_label TEXT NOT NULL,
  destination_lat   DOUBLE PRECISION NOT NULL CHECK (destination_lat BETWEEN -90 AND 90),
  destination_lng   DOUBLE PRECISION NOT NULL CHECK (destination_lng BETWEEN -180 AND 180),
  mode              TEXT NOT NULL CHECK (mode IN ('outbound', 'return', 'round')),
  vehicle_id        UUID REFERENCES vehicle(id) ON DELETE SET NULL,
  vehicle_name      TEXT,
  fuel_type         TEXT REFERENCES fuel_type(code),
  consumption_profile TEXT NOT NULL CHECK (consumption_profile IN ('city', 'highway', 'average', 'custom')),
  km_per_liter      NUMERIC(6,2) NOT NULL CHECK (km_per_liter > 0),
  price_per_liter   NUMERIC(8,3) NOT NULL CHECK (price_per_liter > 0),
  passengers        INTEGER NOT NULL CHECK (passengers BETWEEN 0 AND 60),
  include_driver    BOOLEAN NOT NULL,
  participants      INTEGER NOT NULL CHECK (participants >= 0),
  total_distance_km NUMERIC(10,3) NOT NULL,
  total_liters      NUMERIC(10,3) NOT NULL,
  fuel_cost         NUMERIC(10,2) NOT NULL,
  expenses_total    NUMERIC(10,2) NOT NULL,
  total_cost        NUMERIC(10,2) NOT NULL,
  per_person        NUMERIC(10,2)
);
CREATE INDEX trip_by_user_date ON trip(user_id, created_at DESC);

-- Trechos da viagem (ida e volta calculados separadamente), com o traçado para reuso offline.
CREATE TABLE trip_route (
  trip_id           UUID NOT NULL REFERENCES trip(id) ON DELETE CASCADE,
  direction         TEXT NOT NULL CHECK (direction IN ('outbound', 'return')),
  distance_meters   INTEGER NOT NULL CHECK (distance_meters > 0),
  duration_seconds  INTEGER NOT NULL CHECK (duration_seconds >= 0),
  encoded_polyline  TEXT NOT NULL,
  description       TEXT,
  liters            NUMERIC(10,3) NOT NULL,
  cost              NUMERIC(10,2) NOT NULL,
  PRIMARY KEY (trip_id, direction)
);

CREATE TABLE additional_expense (
  trip_id   UUID NOT NULL REFERENCES trip(id) ON DELETE CASCADE,
  kind      TEXT NOT NULL CHECK (kind IN ('tolls', 'parking', 'food', 'other')),
  amount    NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  PRIMARY KEY (trip_id, kind)
);

-- Postos: apenas referência ao Google Place ID e preços INFORMADOS PELO USUÁRIO (com data).
-- Dados do Google não são armazenados permanentemente (termos de uso e atualidade).
CREATE TABLE gas_station_price_report (
  id            BIGSERIAL PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  place_id      TEXT NOT NULL,
  station_name  TEXT NOT NULL,
  fuel_type     TEXT NOT NULL REFERENCES fuel_type(code),
  price         NUMERIC(8,3) NOT NULL CHECK (price > 0),
  informed_at   TIMESTAMPTZ NOT NULL
);
