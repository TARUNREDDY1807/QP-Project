"""
query_engine.py
---------------
MQX Platform – Custom In-Memory Query Indexing Benchmark

Demonstrates three lookup strategies on N synthetic patient records:
  1. Sequential Scan (no index)
  2. B+ Tree Index  (sorted list + bisect binary search)
  3. Hash Index     (Python dict)

Returns timing metrics in milliseconds for Recharts visualisation.
"""
import time
import random
import bisect
import config

# ── Synthetic data generation ──────────────────────────────────────────────

def _generate_records(n: int = 10_000) -> list[dict]:
    """Generate n synthetic patient record dicts keyed by patient_id."""
    random.seed(0)
    records = []
    diseases = [
        "Diabetes", "Hypertension", "Asthma", "Heart Disease",
        "Pneumonia", "Kidney Disease", "Viral Fever", "COVID History",
        "Stroke Recovery", "COPD",
    ]
    for i in range(1, n + 1):
        records.append({
            "id":      i,
            "name":    f"Patient_{i:05d}",
            "age":     random.randint(18, 85),
            "disease": random.choice(diseases),
            "risk":    random.randint(0, 100),
            "ward":    random.choice(["ICU", "General", "Emergency", "Pediatric"]),
            "bp_sys":  random.randint(90, 190),
        })
    return records


# ── B+ Tree (via sorted list + bisect) ────────────────────────────────────

class BPlusTreeIndex:
    """Simplified B+ Tree behaviour using a sorted key list + mapping."""
    def __init__(self, records: list[dict], key: str = "id"):
        self._keys   = sorted(r[key] for r in records)
        self._lookup = {r[key]: r for r in records}

    def search(self, value) -> dict | None:
        pos = bisect.bisect_left(self._keys, value)
        if pos < len(self._keys) and self._keys[pos] == value:
            return self._lookup[value]
        return None

    def range_search(self, lo, hi) -> list[dict]:
        left  = bisect.bisect_left(self._keys, lo)
        right = bisect.bisect_right(self._keys, hi)
        return [self._lookup[k] for k in self._keys[left:right]]


# ── Hash Index ─────────────────────────────────────────────────────────────

class HashIndex:
    def __init__(self, records: list[dict], key: str = "id"):
        self._table = {r[key]: r for r in records}

    def search(self, value) -> dict | None:
        return self._table.get(value)


# ── Benchmark runner ───────────────────────────────────────────────────────

def run_benchmark(n: int | None = None) -> dict:
    """
    Run 500 random point-lookups using each strategy on n records.
    Returns timing in ms plus sample results.
    """
    n = n or config.BENCHMARK_N
    records  = _generate_records(n)
    ids      = [r["id"] for r in records]
    queries  = [random.choice(ids) for _ in range(500)]

    # 1. Sequential Scan
    t0 = time.perf_counter()
    for qid in queries:
        _ = next((r for r in records if r["id"] == qid), None)
    seq_ms = round((time.perf_counter() - t0) * 1000, 3)

    # 2. B+ Tree
    btree = BPlusTreeIndex(records, "id")
    t0 = time.perf_counter()
    for qid in queries:
        _ = btree.search(qid)
    btree_ms = round((time.perf_counter() - t0) * 1000, 3)

    # 3. Hash Index
    hindex = HashIndex(records, "id")
    t0 = time.perf_counter()
    for qid in queries:
        _ = hindex.search(qid)
    hash_ms = round((time.perf_counter() - t0) * 1000, 3)

    # ── Predefined clinical query examples (disease filter) ────────────────
    clinical_queries = {}
    labels = ["ICU Patients", "Diabetic", "High Risk (>75)", "BP > 150"]
    filters = [
        lambda r: r["ward"] == "ICU",
        lambda r: r["disease"] == "Diabetes",
        lambda r: r["risk"] > 75,
        lambda r: r["bp_sys"] > 150,
    ]
    for label, flt in zip(labels, filters):
        t0 = time.perf_counter()
        matched = [r for r in records if flt(r)]
        t1 = time.perf_counter()
        clinical_queries[label] = {
            "count": len(matched),
            "time_ms": round((t1 - t0) * 1000, 3),
        }

    return {
        "record_count": n,
        "query_count":  500,
        "benchmark": {
            "Sequential Scan": seq_ms,
            "B+ Tree Index":   btree_ms,
            "Hash Index":      hash_ms,
        },
        "speedup": {
            "btree_vs_seq": round(seq_ms / btree_ms, 1) if btree_ms else 0,
            "hash_vs_seq":  round(seq_ms / hash_ms,  1) if hash_ms  else 0,
        },
        "clinical_queries": clinical_queries,
    }


if __name__ == "__main__":
    import json
    result = run_benchmark()
    print(json.dumps(result, indent=2))