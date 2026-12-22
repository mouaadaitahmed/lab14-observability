# Résultats bruts JMeter

Ce dossier reçoit les résultats générés localement par la campagne :

```text
results/<stack>/<scenario>/<users>.jtl          résultats bruts JMeter (CSV)
results/<stack>/<scenario>/<users>-dashboard/   rapport HTML JMeter
results/<stack>/<scenario>/<users>-docker-stats-before.txt
results/<stack>/<scenario>/<users>-docker-stats-after.txt
results/summary.md / summary.csv                synthèse (scripts/analyze-results.py)
```

Lancer la campagne : `./scripts/run-benchmark.sh` (Linux/macOS) ou
`.\scripts\run-benchmark.ps1` (Windows). Les fichiers `.jtl` et dashboards sont
volumineux et propres à la machine de mesure : ils ne sont pas versionnés
(voir `.gitignore`), seul `summary.md` peut être conservé avec le rapport rempli.
