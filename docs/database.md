# Dados

## Armazenamento local (IndexedDB) — usado pelo MVP

Banco `quanto-vou-gastar`, definido em `frontend/src/services/database.ts`.

| Store | Chave | Conteúdo |
|---|---|---|
| `vehicles` | `id` (índice `createdAt`) | `Vehicle`: nome, marca, modelo, tipo, `consumption[fuel] = { city?, highway?, average? }` |
| `fuelPrices` | `fuelType` | Preço atual + `history[]` (até 20 preços informados, com data) |
| `trips` | `id` (índice `createdAt`) | `TripRecord`: pontos, paradas e coordenadas, modalidade, **rotas completas (polyline)**, veículo, combustível, consumo, preço, passageiros, despesas e totais |
| `stationPrices` | `stationId:fuelType` (índice `stationId`) | Preço visto pelo usuário em um posto, com data |
| `settings` | string | `defaultVehicleId` |

O rascunho da simulação em andamento fica no `localStorage` (`qvg-trip-draft`), para não se perder ao recarregar.

### Migrações
`DB_VERSION` e a lista `migrations` em `database.ts`: cada item leva o banco de uma versão à seguinte. Para mudar o esquema:
1. Incremente `DB_VERSION`.
2. **Adicione** uma função ao final de `migrations` (nunca altere as já publicadas).
3. Transforme os registros existentes dentro da migração, se necessário.

Assim, a atualização do PWA preserva os dados do usuário.

### Backup
Os dados ficam só no dispositivo. O app solicita armazenamento persistente (`navigator.storage.persist()`), mas limpar os dados do site apaga tudo. Exportar e importar dados é a próxima evolução natural (ver "Sincronização futura").

## PostgreSQL — preparado, não obrigatório

`backend/src/database/migrations/0001_initial_schema.sql` espelha as entidades locais com integridade referencial e `CHECK`s de regra de negócio:
`app_user`, `fuel_type`, `vehicle`, `vehicle_consumption`, `fuel_price`, `trip`, `trip_route`, `additional_expense`, `gas_station_price_report`.

```
app_user 1─N vehicle 1─N vehicle_consumption N─1 fuel_type
app_user 1─N fuel_price N─1 fuel_type
app_user 1─N trip 1─N trip_route
                trip 1─N additional_expense
app_user 1─N gas_station_price_report
```

Subir localmente: `docker compose --profile cloud up postgres` (a migração roda na criação do volume).

### Sincronização futura (roteiro)
1. Identidade anônima por dispositivo ou login opcional (`app_user`).
2. Prisma ORM a partir desse esquema (`prisma db pull`) e repositórios em `backend/src/database/repositories`.
3. Endpoints `/api/v1/sync/push|pull` com `updated_at` para resolver conflitos (o mais recente vence).
4. Backup: `pg_dump` diário + retenção de 7/30 dias.

Dados do Google (postos, rotas) não são armazenados permanentemente no servidor: só o Place ID e os dados informados pelo usuário.
