# Measuring After Effects queries

One pass on a Mac with AE 26.5.3 already running and the disposable live-v2 fixture open. Each row used one runner call. Times include process startup. Counts use o200k_base on JSON stdout only. They exclude tool definitions, instructions, image inputs and model responses. These are different query scopes, not a comparison of agent end-to-end performance.

| Task | JSON tokens | Wall ms |
|---|---:|---:|
| Project summary | 536 | 137 |
| Find Batch comp | 119 | 208 |
| All layer details | 469 | 180 |
| Layer names | 119 | 181 |
| Text layers | 63 | 198 |
| Title details | 467 | 141 |
| Title opacity only | 59 | 175 |
| Check expressions and sources | 28 | 141 |
| Find animated opacity | 108 | 236 |
| Preview batch | 27 | 140 |

To reproduce, use a fresh empty AE project with scripting enabled. Run `node tests/live-v2.js` from the repository root. It creates and saves a disposable project in a new temporary directory, tests edits, exports a MOGRT, and leaves the fixture open. The render-variations test is a dry run. Then run `uv run --with tiktoken python tests/benchmark.py`. Use `npm test` for simulated tests without AE.
