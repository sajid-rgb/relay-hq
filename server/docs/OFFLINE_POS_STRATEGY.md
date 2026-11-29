# Offline POS & Kitchen Display System (KDS) Architecture

## 1. The Offline Problem in Food & Beverage
In brick-and-mortar restaurants, internet outages occur frequently. If POS terminals stop working when the internet drops, restaurants lose revenue and customers cannot be served. 

This document outlines the architecture ensuring:
1. **POS terminals continue generating valid orders and receipts without internet.**
2. **Kitchen Display Systems (KDS) receive and process food orders locally without internet.**
3. **All offline transactions sync reliably to HQ upon reconnection without data loss or duplicates.**

---

## 2. Local Outlet Architecture (Offline LAN Mesh)

Each outlet operates a **Local In-Store Edge Server** (or designates one primary POS terminal as the local hub) connected over the local Wi-Fi / Ethernet LAN:

```mermaid
flowchart TD
    subgraph CloudHQ["Cloud HQ (Internet)"]
        CentralAPI["Central Cloud Backend API"]
        CentralDB[("Cloud PostgreSQL")]
    end

    subgraph StoreLAN["Physical Outlet (Local LAN - Offline Capable)"]
        EdgeHub["In-Store Edge Hub / Master POS<br/>(Local Node.js + SQLite / PostgreSQL)"]
        POS1["POS Terminal 1 (Cashier)"]
        POS2["POS Terminal 2 (Drive-Thru)"]
        KDS["Kitchen Display System (KDS)"]
    end

    POS1 -->|WebSocket / HTTP over LAN| EdgeHub
    POS2 -->|WebSocket / HTTP over LAN| EdgeHub
    EdgeHub -->|Instant WebSockets over LAN| KDS
    EdgeHub -.->|Background Sync Queue (when online)| CentralAPI
    CentralAPI --> CentralDB
```

---

## 3. Real-Time POS & KDS Communication During Internet Outage

1. **Local Area Network (LAN) Independence**:
   - The Kitchen Display System (KDS) and POS terminals do **not** communicate via the internet.
   - They connect directly to the in-store Edge Hub over the local network via **WebSockets / mDNS (Bonjour)**.
2. **Order Routing Flow**:
   - When Cashier on POS 1 rings up a burger:
     1. POS 1 sends the order payload over local HTTP/WebSocket to the in-store Hub (`http://192.168.1.100:5000/orders`).
     2. The Hub writes the order to its local SQLite/Postgres database.
     3. The Hub broadcasts an instant WebSocket event `order:new` to the KDS tablet in the kitchen.
     4. The kitchen staff sees the order appear immediately and begins cooking.
   - **Zero internet dependence**: Kitchen operations run smoothly even if the ISP cable is severed.

---

## 4. Offline Sequential Receipt Generation (No Race Collisions)

A core challenge of offline mode is avoiding receipt number collisions when multiple offline POS machines ring orders simultaneously.

### Strategy: Machine-Scoped Composite Sequences
Instead of relying on central cloud counters, receipt numbers use a machine-partitioned composite key:

$$\text{Receipt Format} = \text{[OUTLET\_CODE]}-\text{[POS\_TERMINAL\_ID]}-\text{[LOCAL\_SEQUENCE\_NUMBER]}$$

- **Example**:
  - POS Terminal 1 generates: `OUT-DT-POS1-000101`, `OUT-DT-POS1-000102`
  - POS Terminal 2 generates: `OUT-DT-POS2-000045`, `OUT-DT-POS2-000046`

**Guarantees**:
- Mathematically impossible to produce duplicate receipt numbers across terminals or between offline and online periods.
- Each terminal maintains its own local autoincrement counter in local storage/SQLite.

---

## 5. Offline-to-Cloud Sync Protocol (Reconnection Flow)

When internet connectivity is restored, the Edge Hub initiates a **Store-and-Forward Replay Queue**:

```mermaid
sequenceDiagram
    autonumber
    participant LocalHub as In-Store Edge Hub
    participant CloudAPI as Central Cloud Backend API
    participant CloudDB as Cloud PostgreSQL

    Note over LocalHub: Network Reconnected!
    LocalHub->>CloudAPI: POST /api/sync/batch (Batch of Offline Orders + Idempotency Keys)
    
    loop For each offline order
        CloudAPI->>CloudDB: Check idempotency_key (client_order_uuid)
        alt Not already processed
            CloudAPI->>CloudDB: Deduct Central Stock & Insert Historical Order
        else Already exists (Duplicate re-transmission)
            CloudAPI->>CloudDB: Skip insert (Idempotent acknowledge)
        end
    end

    CloudAPI-->>LocalHub: 200 OK { synced_order_ids: [...] }
    LocalHub->>LocalHub: Mark local orders as SYNCED
```

### Conflict Resolution Strategy:
1. **Idempotency Keys**: Every offline order is tagged with a `client_order_uuid` (UUIDv4) upon creation. If a network blip occurs during sync and the batch is re-sent, the cloud deduplicates safely.
2. **Stock Adjustments**:
   - Offline orders represent physical items that were **already handed to customers**.
   - Cloud inventory treats synced offline orders as authoritative inventory deductions. If physical inventory was depleted past expected counts, a `negative_stock_reconciliation` audit record is flagged for the outlet manager to review, without rejecting the customer's completed sale.
