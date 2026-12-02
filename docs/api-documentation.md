# API REST — v1

Base: `/api/v1`. Todas as respostas usam um envelope padronizado:

```json
{ "data": { ... } }
{ "error": { "code": "VALIDATION_ERROR", "message": "Dados inválidos.", "details": [ ... ] } }
```

| Código | HTTP | Quando |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Corpo/consulta inválidos |
| `ADDRESS_NOT_FOUND` | 404 | Geocodificação sem resultado |
| `ROUTE_NOT_FOUND` | 404 | Não há rota de carro entre os pontos |
| `NOT_FOUND` | 404 | Rota HTTP inexistente |
| `RATE_LIMITED` | 429 | Limite de requisições excedido (padrão 60/min por IP) |
| `EXTERNAL_SERVICE_UNAVAILABLE` | 502 | Google indisponível, timeout ou chave recusada |
| `EXTERNAL_SERVICE_NOT_CONFIGURED` | 503 | `GOOGLE_MAPS_SERVER_KEY` ausente |
| `INTERNAL_ERROR` | 500 | Erro inesperado (detalhes apenas no log) |

## `GET /health`
`{ "data": { "status": "ok", "googleMapsConfigured": true } }`

## `GET /maps/geocode`
Endereço → coordenadas (`?address=Av.%20Paulista`) ou reverso (`?lat=-23.56&lng=-46.65`). Google Geocoding API.
```json
{ "data": { "results": [ { "location": { "lat": -23.56, "lng": -46.65 }, "formattedAddress": "...", "placeId": "..." } ] } }
```

## `POST /routes/calculate`
Rota real de carro pelas vias (Google Routes API `computeRoutes`, `TRAFFIC_UNAWARE`, com estimativa de pedágios).
```json
// requisição
{ "origin": { "lat": -23.55, "lng": -46.63 }, "destination": { "lat": -22.90, "lng": -47.06 },
  "intermediates": [ { "lat": -22.90, "lng": -47.06 } ], "alternatives": true }
// resposta
{ "data": { "calculatedAt": "2026-12-02T10:00:00.000Z", "routes": [ {
  "index": 0, "distanceMeters": 96000, "durationSeconds": 5400, "encodedPolyline": "...",
  "description": "Rod. dos Bandeirantes", "labels": ["DEFAULT_ROUTE"], "warnings": [],
  "hasTolls": true, "tollEstimates": [ { "currencyCode": "BRL", "amount": 28.8 } ],
  "segments": [ { "distanceMeters": 96000, "durationSeconds": 5400 } ] } ] } }
```
- `intermediates` (opcional, até 25): paradas na ordem de visita. Com paradas, o Google **não** calcula rotas alternativas.
- `segments`: um trecho por par de pontos consecutivos (origem → parada 1 → … → destino); a soma é `distanceMeters`.
Ida e volta são duas chamadas: ida = origem → paradas → destino; volta = destino → origem (direta) ou destino → paradas em ordem inversa → origem, conforme a opção do usuário.

## `POST /routes/alternatives`
Igual a `/routes/calculate`, sempre com rotas alternativas.

## `POST /gas-stations/near-route`
Postos ao longo do traçado (Places API New — Text Search com `searchAlongRouteParameters`).
```json
{ "encodedPolyline": "..." }
```

## `POST /gas-stations/search`
Postos num raio (Places API New — Nearby Search, ordenados por distância).
```json
{ "center": { "lat": -23.55, "lng": -46.63 }, "radiusMeters": 5000 }
```

Resposta das duas:
```json
{ "data": { "source": "google-places", "fetchedAt": "...", "stations": [ {
  "id": "ChIJ...", "name": "Posto X", "address": "...", "location": { "lat": 0, "lng": 0 },
  "googleMapsUri": "https://maps.google.com/?cid=...", "rating": 4.3, "userRatingCount": 120, "openNow": true,
  "fuelPrices": [ { "type": "REGULAR_UNLEADED", "currencyCode": "BRL", "price": 6.19, "updatedAt": "2026-11-30T10:00:00Z" } ] } ] } }
```
`fuelPrices` só traz preços que a fonte publica **com data de atualização**; fica vazio quando não há dado (comum no Brasil). O app nunca preenche preços que não vieram da fonte ou do usuário.

## Endpoints que não existem de propósito
Veículos, viagens, preços e divisão de custos são locais (IndexedDB e funções puras). Criar endpoints para eles só replicaria operações locais. Quando houver sincronização em nuvem, eles entram como `/api/v1/sync/*` (ver [database.md](database.md)).
