# BLOOM · Where Knowledge Grows

BLOOM is a single-user local RAG workbench. Ask Sprout a question, plant a document in Fern’s greenhouse, and follow its passages into the answer. One full-screen Three.js garden connects the journal, persistent memory and retrieval pipeline. The scenery, characters, lettering and interface icons are rendered from code. The frontend ships its renderer locally.

## Run on Windows

From the project directory with a 64-bit Python installation (tested with Python 3.13), run these PowerShell commands. If the project virtual environment already has the dependencies, go straight to the final command.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open [BLOOM on localhost](http://127.0.0.1:8000). The included `start.ps1` runs the same server using the project virtual environment. Both the UI and API use port 8000. Node is needed only for browser development tests.

BLOOM reads `GROQ_API_KEY` from the root `.env` on the server. A new installation can use `.env.example` as a template. Preserve your existing key when updating. The backend discovers model IDs available to the account on demand.

### Local semantic model

The first document upload needs a complete `sentence-transformers/all-MiniLM-L6-v2` installation in the Hugging Face cache. Download the tokenizer and CPU weights ahead of time with the following command. General chat can run independently of the embedding model.

```powershell
.\.venv\Scripts\python.exe -c "from huggingface_hub import snapshot_download; from backend.embeddings import MODEL,REVISION; snapshot_download(MODEL,revision=REVISION,allow_patterns=['model.safetensors','*.json','vocab.txt'],ignore_patterns=['onnx/*','openvino/*'])"
```

For an offline installation, set `BLOOM_EMBEDDING_PATH` to a complete local copy of that pinned model. The model cache contains program resources. Your greenhouse starts with zero uploaded documents.

## Visit the garden

Click the laptop to open chat. The camera follows Sprout to the desk. Use **Garden** or **Esc** to return to the overview. Your conversation, unsent draft, chat mode and document selection stay in place. Click the little notebook next to the keyboard to open conversation history.

| Location | What to try |
| --- | --- |
| Outdoor desk | Send a follow-up, start a new journal, open History or switch to Document chat. Shift+Enter adds a line. |
| The Greenhouse | Drop PDF, TXT or DOCX files. Inspect a plant for source metadata and a text preview, select it for chat, or remove it. |
| Memory Orchard | Introduce yourself in chat, then inspect saved facts, edit a fact, or explore which turns enter the model window. |
| Research Pond | Inspect actual model usage, timings, retrieval scores and the steps recorded for the latest question. |
| Mushroom cottage | Adjust model, context, retrieval, graphics and animation preferences. Save chunk settings before rebuilding older documents. |

Use the plus and minus controls to zoom. The reset button above them returns to the default view. You can also use Tab and Enter to choose a label, shortcut or menu entry. The menu works without WebGL. Pause animation from the top right or open the cottage for lightweight graphics, reduced motion and sound. Phones use full-screen panels with their own scrolling.

Each planting bench holds up to 12 document pots. Each orchard grove holds up to 12 saved facts. Use the bench or grove control to cycle through larger collections. The panel always lists the entire collection. During retrieval, a gold ring marks matching pots and flowers at the desk represent retrieved passages. Expand a citation to see the actual text used for the answer.

## Terminal baseline

```powershell
.\.venv\Scripts\python.exe original_chatbot.py
```

Use `/history`, `/clear` and `/exit`. This educational program holds the current terminal session in memory and includes the last three complete turns. The full application adds persisted journals, facts, summaries and retrieval.

## Storage and privacy

Local databases and document data are kept under `data/`, excluded from Git. Stop the server before taking a backup of the whole directory. The Groq key belongs only in the server environment. The browser loads public files from `frontend/`.

Questions, recent conversation, selected facts and summary text can be sent to Groq. Document mode also sends the retrieved passages that fit the prompt. The local embedding model encodes documents on the CPU. Saved conversations and quoted citations may contain sensitive information. Keep the data directory on a trusted device.

The supported deployment is one local server process bound to loopback for one user. A shared deployment requires authentication and isolated data storage. Interactive API documentation is available at [localhost/docs](http://127.0.0.1:8000/docs).

## Tests

```powershell
.\.venv\Scripts\python.exe -m pip install pytest
.\.venv\Scripts\python.exe -m pytest -q
$env:BLOOM_TEST_LIVE_EMBEDDINGS='1'
.\.venv\Scripts\python.exe -m pytest -q tests/test_library.py -k real_semantic_search
```

Python tests use temporary databases and generated text documents. Model fallback tests use a controlled SDK client. Browser checks use intercepted API responses to exercise rendering, event handling and navigation independently.

For browser checks, start BLOOM in one terminal. In a second terminal run the following commands.

```powershell
npm.cmd install --prefix .tools playwright-core@1.58.2
.\.tools\node_modules\.bin\playwright-core.cmd install chromium
node tests/browser.cjs
```

Set `BLOOM_BROWSER` to an installed Chrome executable if you prefer that browser. Screenshots from browser verification go to the ignored `test-results/` directory.

## Scope

BLOOM automatically reads scanned PDF pages with local English OCR. Upload the PDF in the greenhouse as usual. For a previously indexed PDF with skipped scans, open the cottage and choose **Rebuild index**. Printed English works best. Verify important numbers or names against the original page, especially with faint scans or handwriting. OCR uses PyMuPDF and the bundled Tesseract language model in `backend/tessdata/`.

DOCX and TXT citations use passages and available section metadata. A similarity score measures semantic proximity, and a valid citation number identifies a real passage. Read the cited text to evaluate whether it supports a generated claim. The app streams processing events and delivers each completed answer in one message.

See [the development guide](DEVELOPMENT_GUIDE.md) for the code walkthrough and [verification notes](docs/verification.md) for executed checks.

