# City API · current source contract

Local base URL: `http://localhost:3001/api/city`. The same API can serve the browser and future native clients. Public read routes expose pseudonymous city-state identifiers; authenticated routes require the issued guest bearer token. Keep tokens private, never include them in screenshots or logs.

| HTTP | Path | Request / response |
| --- | --- | --- |
| GET | `/world` | `{plots, assets, version}`, public city snapshot |
| GET | `/catalog` | Array of server-defined catalog items |
| POST | `/guest` | No body required; HTTP 201, `{token,user,property,wallet,placements}` |
| GET | `/me` | Bearer; `{user,property,wallet,placements}` |
| POST | `/construction` | Bearer + JSON; `{placement,wallet,version}` |
| POST | `/interpret` | JSON `{"text":"place tree at 10,12"}`; bounded rule-based preview |
| POST | `/logout` | Bearer; revokes token, returns `{revoked:true}` |
| GET | `/events` | Public SSE named `city` carrying world snapshot |

## Types

```ts
type Vec3 = { x:number; y:number; z:number };
type CatalogItem = {
  id:string; name:string; category:string; cost:number;
  size:Vec3; color:string;
};
type Plot = {id:string; ownerId:string; x:number; z:number; width:number; depth:number};
type Placement = {
  id:string; propertyId:string; assetId:string;
  position:Vec3; rotation:Vec3; scale:Vec3;
  floor:number; paid:number;
};
type Wallet = {balance:number; currency:"GENESIS"};
type GuestProfile = {
  user:{id:string; name:string; guest:true};
  property:Plot; wallet:Wallet; placements:Placement[];
};
type World = {plots:Plot[]; assets:Placement[]; version:number};
type ConstructionResult = {placement:Placement|null; wallet:Wallet; version:number};
```

Guest tokens are opaque 32-byte-equivalent URL-safe random strings (43 encoded characters), expire after eight hours, and are stored as hashes server-side. Every guest starts with 500 demo credits and one 20×20 plot. There is no verified GitHub identity or guest account recovery in this interface. Logout does not delete the plot or restore credits.

## Construction request

```json
{
  "action": "place",
  "requestId": "sample-build-01",
  "propertyId": "replace-with-owned-plot-id",
  "assetId": "tree",
  "position": {"x": 10, "y": 0, "z": 12},
  "rotation": {"x": 0, "y": 90, "z": 0},
  "scale": {"x": 1, "y": 1, "z": 1},
  "floor": 0
}
```

- `place` accepts a known `assetId`.
- `move` requires an existing `placementId` and full transform; paid scale cannot change.
- `remove` uses `action`, `requestId`, `propertyId`, `placementId` only. A successful removal returns `placement:null`.
- x/z represent the asset center in local plot coordinates, not global coordinates. y = floor × 3; permitted floors 0–3. Scale on each axis is 0.5–2. Rotation is upright quarter-turn yaw in degrees.
- Server checks ownership, bounds, permitted catalog asset, floor, collision and funds. Surface assets have special overlap rules. Cost = ceiling(base price × max(1, scale.x × scale.z)), removal refunds floor(paid/4).
- Client must send a unique request ID (1–100 letters, digits, underscore or hyphen) for each intended mutation. Retry an uncertain response with the **same** ID and normalized content: the saved result is returned without double charging. A changed request with an old ID is rejected. On replay refetch `/me` to reconcile its possibly older returned balance.

### Error handling and constraints

Malformed input: HTTP 400. Session absent, expired or revoked: 401. Wrong property: 403. Missing placement: 404. Collision, insufficient funds, outside bounds or request conflict: 409. Oversized JSON (8 KiB max): 413. Incorrect content type: 415. Rate limited: 429. Full capacity or storage unavailable: 503. Error bodies use `{error:string}`.

Static catalog includes wall, door, window, floor, roof, sofa, table, chair, bed, tree, lamp, pool and stairs. Source limits: 64 plots, 120 placements per plot, 256 persisted construction records per guest, 32 event subscribers. Capacity is bounded for development; registration stops at the plot limit, and expired guest plots are not reclaimed automatically. Read/write/guest rate limits are per server-observed IP and may affect multiple users behind the same gateway.

## Interpretation and event stream

`POST /interpret` with `{"text":"place tree at 10,12"}` yields a response with original text, `actions` (possibly empty), `requiresConfirmation:true`, and explanatory note. The command recognizer supports a limited catalog vocabulary, not a generative AI endpoint. No placement or debit occurs from interpretation; add current property ID and a request ID to a proposed action and submit only after review.

```js
const events = new EventSource("/api/city/events");
events.addEventListener("city", event => {
  const snapshot = JSON.parse(event.data);
  updateScene(snapshot);
});
```

The event feed reports snapshots following accepted changes; it is not a replay log. Close it when the scene is not active. Re-fetch the authoritative world and session profile on reconnect. Real account ownership, cross-device recovery and contribution-derived currency are not established by this contract.
