# Scaling Strategy: 10 Outlets & 100,000 Transactions / Month

## 1. Workload Analysis

At 10 outlets and 100,000 transactions per month:
- **Average Throughput**: $\approx 3,333\text{ transactions/day} \approx 2.3\text{ transactions/minute}$ across the entire chain.
- **Peak Lunch/Dinner Rush (80/20 Rule)**: $80\%$ of sales occur in a 4-hour window $\rightarrow \approx 20\text{ to }40\text{ transactions/second (TPS)}$ burst capacity across all outlets.
- **Database Size Growth**:
  - Each order produces 1 `orders` row ($\approx 200$ bytes) and an average of 3 `order_items` rows ($\approx 150$ bytes each).
  - Monthly table growth: $100,000\text{ orders} + 300,000\text{ order items} \approx 65\text{ MB/month} \approx 780\text{ MB/year}$.

This volume can be comfortably served by a single optimized PostgreSQL primary with the following strategic design patterns:

---

## 2. Database Scaling Strategies

### A. Connection Pooling (PgBouncer)
Direct database connections consume significant RAM and process overhead on PostgreSQL.
- **Strategy**: Deploy **PgBouncer** in transaction pooling mode in front of PostgreSQL.
- **Benefit**: Retains a steady pool of 20-30 physical database connections while supporting hundreds of concurrent Express worker connections across POS terminals.

### B. Read-Write Splitting (Primary + Read Replica)
- **Primary Node**: Handles all checkout transactions (`POST /api/orders`), inventory deductions, and receipt number generation.
- **Read Replica (Asynchronous Replication)**:
  - HQ reporting queries (`GET /api/reports/*`) and POS menu fetches (`GET /api/menu/outlets/:id`) run against the read replica.
  - Heavy analytical aggregate queries never lock or degrade write performance on the primary transactional database.

### C. Table Partitioning
- Partition the `orders` and `order_items` tables by range on `created_at` (monthly partitions):
  ```sql
  CREATE TABLE orders (
    ...
  ) PARTITION BY RANGE (created_at);

  CREATE TABLE orders_2026_11 PARTITION OF orders
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
  ```
- **Benefits**:
  - Queries filtering by date range scan only the relevant partition (partition pruning).
  - Historical data older than 2 years can be detached and archived to cheap object storage (e.g. S3/Parquet).

---

## 3. Reporting Performance Considerations

### A. Materialized Views with Periodic Refresh
Running complex aggregation (`SUM`, `COUNT`, `AVG`) across hundreds of thousands of rows on every dashboard load causes unnecessary latency.
- Create a materialized view for daily outlet metrics:
  ```sql
  CREATE MATERIALIZED VIEW mv_daily_outlet_sales AS
  SELECT 
    outlet_id,
    date_trunc('day', created_at) AS sale_date,
    COUNT(id) AS total_orders,
    SUM(total_amount) AS daily_revenue
  FROM orders
  GROUP BY outlet_id, date_trunc('day', created_at);

  CREATE UNIQUE INDEX ON mv_daily_outlet_sales (outlet_id, sale_date);
  ```
- Refresh concurrently every 5 to 15 minutes via a cron worker:
  ```sql
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_outlet_sales;
  ```

### B. In-Memory Caching (Redis)
- **Menu Cache**: Outlet menus rarely change. Cache `outlet_menu:{outletId}` in Redis with a 1-hour TTL. Invalidate the cache immediately upon HQ updating or reassigning an item.
- **Real-Time Dashboards**: Store today's rolling revenue in Redis counters via atomic `HINCRBYFLOAT` when orders complete.

---

## 4. Infrastructure & Architectural Evolution

```mermaid
flowchart TD
    subgraph Clients["Clients"]
        POS1["POS Outlets 1..10"]
        HQ["HQ Web Dashboard"]
    end

    subgraph LB["Load Balancer"]
        ALB["AWS ALB / NGINX"]
    end

    subgraph AppCluster["Application Tier (Stateless Express API)"]
        Node1["Node.js Instance 1"]
        Node2["Node.js Instance 2"]
    end

    subgraph DataTier["Data Tier"]
        Redis[("Redis (Menu Cache & Counters)")]
        PgBouncer["PgBouncer Connection Pooler"]
        PG_Primary[("PostgreSQL Primary (Writes)")]
        PG_Replica[("PostgreSQL Replica (Read Reports)")]
    end

    Clients --> ALB
    ALB --> AppCluster
    AppCluster --> Redis
    AppCluster --> PgBouncer
    PgBouncer -->|Writes| PG_Primary
    PgBouncer -->|Reports / Menus| PG_Replica
    PG_Primary -.->|Async Streaming Replication| PG_Replica
```

1. **Stateless API Tier**:
   - Run Express in Docker containers managed by AWS ECS / Kubernetes (EKS) or Google Cloud Run.
   - Autoscaling policies trigger additional Node instances based on CPU ($>70\%$) or Request Queue depth.
2. **Reliable Network & Disaster Recovery**:
   - Automated continuous WAL archiving (e.g. via pgBackRest or AWS RDS Automated Backups) with point-in-time recovery (PITR) up to the minute.
