# SONAPSE Twin Lab

An offline-capable experiment runner that splits a campaign across two machines, one CPU worker per machine. It does not pool CPUs for a single job, train model weights, or require a server, account token or paid compute.

## Run the pilot

Use Node.js 22 or later. No packages to install.

```text
node worker.cjs plan
node worker.cjs run surface
node worker.cjs run chicken
```

Run one role on each machine, or run both roles on one machine to reproduce the results. The roles are labels, not hardware requirements. Each role takes four independent seed shards. Completed shards are saved atomically and skipped when rerun. An interrupted shard starts again from the beginning.

Copy all eight receipt files to the same `results/paired-baselines-v1/` folder before merging. In PowerShell:

```powershell
$files = @(Get-ChildItem results/paired-baselines-v1/seed-*.json | ForEach-Object FullName)
node worker.cjs merge @files
```

This validates the campaign and seed assignments, rejects duplicates, recalculates each shard's metrics and writes `combined-report.json`. To validate the published receipts instead, point the first command at `pilot/paired-baselines-v1/receipts/seed-*.json`. The runner hashes its source bytes; keep the original line endings when checking the archived receipts.

## Two-laptop pilot results

[Combined report and eight seed receipts](pilot/paired-baselines-v1) from Windows ARM64 and x64 workers. Each baseline was evaluated on 4,096 synthetic cases. Machine-local paths, logs and per-job timestamps were not included.

| Task | Comparison | Result |
| --- | --- | ---: |
| SONAPSE-style static noisy bit | Last frame | 3,469 / 4,096 (84.7%) |
| SONAPSE-style static noisy bit | Five-frame majority | 3,985 / 4,096 (97.3%) |
| SUPERMIX-style route and budget | Manhattan chose the same stall as exact BFS | 2,747 / 4,096 (67.1%) |
| SUPERMIX-style route and budget | Manhattan matched stall, cost and budget verdict | 2,141 / 4,096 (52.3%) |

These toy tasks validate the split, replay and merge workflow. They are not trained-model results, tests on the published SUPERMIX dataset, or evidence of a speedup.

## Optional Windows sign-in

The included `resume.ps1` reads two local files alongside the script. Neither is tracked by Git.

```powershell
'surface' | Set-Content worker-role.txt # use 'chicken' for the second role
(Get-Command node).Source | Set-Content node-path.txt
.\resume.ps1
```

To automate it, create a Task Scheduler entry that runs the script at your sign-in with AC power required and overlapping launches disabled. Cloning this repo does not install that task. Restarting the worker was verified on both laptops; a full reboot test was not performed.
