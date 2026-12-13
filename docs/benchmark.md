# Measuring After Effects queries

One pass on a Mac with AE 26.5.3 already running and the disposable live-v2 fixture open. Each row used one runner call. Times include process startup. Counts use o200k_base on JSON stdout only. They exclude tool definitions, instructions, image inputs and model responses. These are different query scopes, not a comparison of agent end-to-end performance.

| Task | JSON tokens | Wall ms |
|---|---:|---:|
| Project summary | 537 | 136 |
| Find Batch comp | 120 | 152 |
| All layer details | 469 | 165 |
| Layer names | 119 | 135 |
| Text layers | 63 | 152 |
| Title details | 467 | 155 |
| Title opacity only | 59 | 181 |
| Check expressions and sources | 28 | 177 |
| Find animated opacity | 201 | 128 |
| Preview batch | 27 | 110 |

To reproduce, use a fresh empty AE project with scripting enabled. Run `node tests/live-v2.js` from the repository root. It creates and saves a disposable project in a new temporary directory, tests edits, exports a MOGRT, and leaves the fixture open. The render-variations test is a dry run. Then run `uv run --with tiktoken python tests/benchmark.py`. Use `npm test` for simulated tests without AE.
