#!/usr/bin/env python3
"""Analyse les fichiers .jtl (CSV JMeter) sous results/ et génère summary.md + summary.csv.

Structure attendue : results/<stack>/<scenario>/<users>.jtl
Exemple : results/spring/read/100.jtl
"""
import argparse
import csv
import math
import statistics
import sys
from pathlib import Path


def percentile(sorted_values, pct):
    if not sorted_values:
        return 0.0
    rank = math.ceil(pct / 100 * len(sorted_values))
    index = min(max(rank, 1), len(sorted_values)) - 1
    return sorted_values[index]


def analyze_file(path):
    elapsed = []
    errors = 0
    first_ts = None
    last_ts = None
    with path.open(newline="", encoding="utf-8", errors="replace") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames is None or "elapsed" not in reader.fieldnames:
            raise ValueError(f"{path} : en-tête JTL CSV introuvable (elapsed)")
        for row in reader:
            try:
                elapsed.append(float(row["elapsed"]))
                ts = float(row.get("timeStamp") or 0)
            except (TypeError, ValueError):
                continue
            if str(row.get("success", "true")).lower() != "true":
                errors += 1
            if ts:
                first_ts = ts if first_ts is None else min(first_ts, ts)
                last_ts = ts if last_ts is None else max(last_ts, ts)
    if not elapsed:
        raise ValueError(f"{path} : aucun échantillon")
    elapsed.sort()
    duration_s = 0.0
    if first_ts is not None and last_ts is not None and last_ts > first_ts:
        duration_s = (last_ts - first_ts) / 1000.0
    throughput = len(elapsed) / duration_s if duration_s else 0.0
    return {
        "samples": len(elapsed),
        "avg_ms": statistics.fmean(elapsed),
        "median_ms": statistics.median(elapsed),
        "p90_ms": percentile(elapsed, 90),
        "p95_ms": percentile(elapsed, 95),
        "p99_ms": percentile(elapsed, 99),
        "min_ms": elapsed[0],
        "max_ms": elapsed[-1],
        "throughput_rps": throughput,
        "error_pct": 100.0 * errors / len(elapsed),
    }


def collect(results_dir):
    rows = []
    for path in sorted(results_dir.glob("*/*/*.jtl")):
        stack, scenario, users = path.parts[-3], path.parts[-2], path.stem
        stats = analyze_file(path)
        rows.append({"stack": stack, "scenario": scenario, "users": users, **stats})
    rows.sort(key=lambda r: (r["scenario"], int(r["users"]) if r["users"].isdigit() else 0, r["stack"]))
    return rows


def fmt(value):
    return f"{value:.2f}"


def write_outputs(results_dir, rows):
    fields = [
        "stack", "scenario", "users", "samples", "avg_ms", "median_ms", "p90_ms",
        "p95_ms", "p99_ms", "min_ms", "max_ms", "throughput_rps", "error_pct",
    ]
    with (results_dir / "summary.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields)
        writer.writeheader()
        for row in rows:
            writer.writerow({k: (fmt(row[k]) if isinstance(row[k], float) else row[k]) for k in fields})

    lines = [
        "# Résumé des résultats JMeter",
        "",
        "Généré par `scripts/analyze-results.py` à partir des fichiers `.jtl` bruts.",
        "Temps en millisecondes, débit en requêtes/seconde.",
        "",
        "| Stack | Scénario | Utilisateurs | Échantillons | Moy. | Médiane | p90 | p95 | p99 | Min | Max | Débit (req/s) | Erreurs % |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for row in rows:
        lines.append(
            "| {stack} | {scenario} | {users} | {samples} | {avg} | {median} | {p90} | {p95} | {p99} | {min} | {max} | {thr} | {err} |".format(
                stack=row["stack"], scenario=row["scenario"], users=row["users"],
                samples=row["samples"], avg=fmt(row["avg_ms"]), median=fmt(row["median_ms"]),
                p90=fmt(row["p90_ms"]), p95=fmt(row["p95_ms"]), p99=fmt(row["p99_ms"]),
                min=fmt(row["min_ms"]), max=fmt(row["max_ms"]),
                thr=fmt(row["throughput_rps"]), err=fmt(row["error_pct"]),
            )
        )
    (results_dir / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--results", default="results", help="Dossier des résultats (défaut : results)")
    args = parser.parse_args()
    results_dir = Path(args.results)
    if not results_dir.is_dir():
        print(f"Dossier introuvable : {results_dir}", file=sys.stderr)
        return 1
    rows = collect(results_dir)
    if not rows:
        print("Aucun fichier results/<stack>/<scenario>/<users>.jtl trouvé.", file=sys.stderr)
        return 1
    write_outputs(results_dir, rows)
    print(f"{len(rows)} fichier(s) analysé(s) -> {results_dir}/summary.md et summary.csv")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
