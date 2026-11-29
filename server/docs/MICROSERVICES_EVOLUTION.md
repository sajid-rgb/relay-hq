# Evolution to Microservices Architecture

## 1. Decomposition Boundaries (Domain-Driven Design)

When moving from a modular monolith to microservices, the system decomposes along bounded business domains:

```mermaid
flowchart LR
    subgraph Gateway["API Gateway / BFF"]
        APIGW["Kong / Envoy API Gateway"]
    end

    subgraph Services["Core Microservices"]
        MenuSvc["Menu Service<br/>(Master Catalog & Outlet Pricing)"]
        InvSvc["Inventory Service<br/>(Stock Levels & Restocking)"]
        OrderSvc["Order / POS Service<br/>(Transactions & Receipts)"]
        ReportSvc["Reporting & Analytics Service<br/>(OLAP / BI Dashboard)"]
    end

    subgraph MessageBroker["Event Bus (Apache Kafka / RabbitMQ)"]
        Events["OrderPlaced<br/>StockDeducted<br/>PriceChanged"]
    end

    APIGW --> MenuSvc
    APIGW --> InvSvc
    APIGW --> OrderSvc
    APIGW --> ReportSvc

    OrderSvc -.->|Publishes OrderPlaced| Events
    Events -.->|Consumes & Deducts| InvSvc
    Events -.->|Consumes & Aggregates| ReportSvc
```

---

## 2. Microservice Domains & Rationale

### 1. Menu & Catalog Service
- **Responsibilities**: Master menu items, categories, SKU management, outlet assignment, price overrides.
- **Why Separate?**: Very high read-to-write ratio (1000:1). Read patterns are static and benefit from aggressive CDN and edge caching. Changes happen infrequently during HQ operational hours.
- **Database**: PostgreSQL or Document store (MongoDB) with Read Replicas.

### 2. Inventory Service
- **Responsibilities**: Real-time stock reservation, replenishment, low-stock threshold monitoring, supplier purchase orders.
- **Why Separate?**: Extremely write-intensive and sensitive to race conditions. Isolating inventory prevents sales traffic spikes from starving other system queries.
- **Database**: Relational DB (PostgreSQL) optimized for row-level locks, or Redis for low-latency atomic reservations.

### 3. Order & Checkout Service
- **Responsibilities**: Order lifecycle, payment processing, sequential receipt generation, order line validation.
- **Why Separate?**: Must maintain $99.99\%$ uptime. If reporting or catalog editing goes down, cashiers must still be able to complete orders.
- **Database**: PostgreSQL with partition by date.

### 4. Reporting & Analytics Service
- **Responsibilities**: HQ financial dashboards, historical sales trends, outlet comparisons, export to CSV/PDF.
- **Why Separate?**: Analytical queries run heavy multi-table joins over large datasets. Keeping analytics separate guarantees that a slow HQ report query will never block or slow down customer checkout lines at physical outlets.
- **Database**: ClickHouse, Snowflake, or PostgreSQL read replica configured for OLAP.

---

## 3. Distributed Transactions: The SAGA Pattern

In a microservices architecture, a single database transaction (`BEGIN...COMMIT`) cannot span multiple databases across services. Instead, we use an **Orchestrated Saga Pattern**:

```mermaid
sequenceDiagram
    autonumber
    actor Cashier
    participant OrderSvc as Order Service
    participant InvSvc as Inventory Service
    participant EventBus as Event Bus (Kafka)
    participant ReportSvc as Reporting Service

    Cashier->>OrderSvc: Submit Order (Items, Outlet)
    OrderSvc->>InvSvc: Reserve Stock (gRPC / HTTP)
    alt Sufficient Stock
        InvSvc-->>OrderSvc: Stock Reserved OK
        OrderSvc->>OrderSvc: Generate Receipt & Commit Order
        OrderSvc->>EventBus: Publish "OrderPlaced" Event
        OrderSvc-->>Cashier: 201 Created (Receipt)
        EventBus->>ReportSvc: Update Revenue Aggregates
    else Insufficient Stock
        InvSvc-->>OrderSvc: Stock Reservation Failed
        OrderSvc-->>Cashier: 400 Bad Request (Insufficient Stock)
    end
```

---

## 4. Operational Challenges & Mitigation

1. **Service-to-Service Communication**:
   - Synchronous requests (e.g. checkout validating stock) use high-performance **gRPC** with strict timeouts and circuit breakers (e.g. Resilience4j).
   - Asynchronous notifications (e.g. reporting updates, notifications) use **Apache Kafka** or **AWS SQS/SNS**.
2. **Distributed Tracing**:
   - Implement **OpenTelemetry** with correlation IDs (`X-Correlation-ID`) passing across all service boundaries, monitored in Jaeger or Datadog.
