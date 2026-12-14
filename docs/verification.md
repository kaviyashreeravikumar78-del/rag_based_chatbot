# BLOOM verification

Verified on Windows with Python 3.13.3, a local MiniLM cache and Chromium. The app runs from one loopback FastAPI process. Test documents and live questions used isolated databases.

| Check | Observed result |
| --- | --- |
| Default Python suite after the full-screen redesign | 26 passed, 2 optional live tests skipped |
| Earlier Python suite with both live flags | 27 passed, including actual MiniLM retrieval and a cited Groq answer |
| Live Groq catalog and short completion | Four candidates returned. The successful request used qwen/qwen3.8-27b and reported 19 input and 3 output tokens |
| Browser with intercepted API | Clicked the physical laptop, notebook, Sprout, landmarks and memory tree. Verified the walk, journal submission, draft restoration, context slider, settings, mobile layout and fallback without WebGL |
| Live browser with isolated storage | Received a real reply through the laptop. Uploaded synthetic TXT, clicked its new plant, selected it for chat, checked the Groq answer and expanded source, verified retrieval highlighting and the pond journey, then deleted the file |
| Visual review | Inspected the full-screen garden, desk, greenhouse, orchard, pond, cottage and phone layout. Adjusted foreground trees, labels, paths and planting positions |

Controlled SDK responses exercised missing credentials, rejection, rate limits, empty completions and fallback. A small deterministic encoder covered duplicate races, source mapping, chunk overlap, rollback, PDF and DOCX parsing. The MiniLM test used an actual 384-dimensional model to distinguish a railway passage from a gardening passage. The live browser test used a separate synthetic greenhouse passage.

The Windows test accounts had different permissions on temporary folders. Running the live suite in a fresh project-local test directory resolved the fixture errors. The final default suite reported deprecation warnings from the installed AnyIO and Starlette packages. The live run also reported a nonfatal pytest cache permission warning.

## Repeat the live checks

These steps make real Groq requests. Use the Python environment and browser dependencies in the README. For the optional Python tests, run the following in PowerShell.

```powershell
$env:BLOOM_TEST_LIVE_EMBEDDINGS = '1'
$env:BLOOM_TEST_LIVE_GROQ = '1'
.\.venv\Scripts\python.exe -m pytest -q
```

For the browser integration check, open a separate PowerShell terminal at the project root and run a test server on port 8796 using fresh storage.

```powershell
$env:BLOOM_DATA_DIR = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8796
```

Run `node tests/browser_live.cjs` from a second terminal. Stop the test server with Ctrl+C and close its terminal after the check. The normal workspace uses port 8000.

The browser checks cover Chromium on this computer. Mobile checks use viewport emulation. The display uses procedural geometry and a CSS fallback. The greenhouse and orchard show 12 items per bench or grove and keep the complete lists in their panels.

