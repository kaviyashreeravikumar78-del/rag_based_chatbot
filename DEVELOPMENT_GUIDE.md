# Growing BLOOM, from a terminal loop to a retrieval application

Start with `original_chatbot.py`, then follow one question through `backend/chat_service.py`. Use the Research Pond while you read. It records the stages that actually ran for your last question. Use a temporary journal and documents you are comfortable sending to Groq.

## 1. Authenticate and make one request

The Groq Python SDK lives on the backend. `ModelService` in `backend/intelligence.py` loads the root dotenv file, obtains the key, and creates a client with a timeout. A missing key is an actionable error. The app can still show your local garden. Restart the process after replacing a rejected key.

A chat completion takes an ordered list of messages. The system role establishes behavior, the user role holds a question, and the assistant role holds a previous answer. You can see the entire baseline prompt in the terminal program’s `build_context` function.

```python
history = [
    {"role": "user", "content": "What is a cotyledon?"},
    {"role": "assistant", "content": "A seed leaf."},
]
messages = build_context("What does it do?", history)
```

The phrase “it” is intelligible because the model sees the prior exchange. Only a successful completion becomes a complete turn. Use the terminal’s history command to see how a follow-up changes the list.

## 2. Keep a moving context window

The baseline appends user and assistant messages in pairs. With a three-turn window, the prompt contains at most six historical messages plus the system instruction and current question. After the fourth successful turn, the next prompt uses turns two through four. Turn one remains available in the full journal.

```text
Saved journal        1  2  3  4  5
Recent at turn 3    [1  2  3]
Recent at turn 5          [3  4  5]
Saved facts         ────────────────── available across sessions
```

The orchard’s slider lets you replay this selection on an actual journal. Changing it explores the history locally. Saving a new window size in the shed changes future prompts.

## 3. Choose a model and enforce a token budget

Model IDs change over time and availability can differ by account. `ModelService.models` checks the live catalog, filters unsuitable candidates and caches the result briefly. `generate` orders compatible candidates, including your preference and the last working model. A failed candidate can lead to a bounded fallback. A rejected credential ends the attempt. Empty text also needs handling, even when the HTTP call succeeded. [Groq model catalog](https://console.groq.com/docs/models)

Tokens are pieces of text used by a model. Two strings with the same character count can tokenize differently. BLOOM estimates prompt size before sending it. It reserves output space and admits bounded context. For a budget of 4,096 and an output reserve of 512, up to 3,584 estimated tokens remain for input. A long current question can exceed the available space by itself. Actual provider usage from the response is recorded separately in the pond.

The model service emits attempts, usage and fallback events. A request counter measures actual completion attempts. It can exceed the number of user questions.

## 4. Give a journal durable memory

SQLite stores structured local records with transactional writes and parameterized queries. Sessions identify independent conversation threads. Messages belong to a session, and saved facts can help across sessions. Start a new journal to see the distinction.

`Memory.add_turn` records a completed pair and looks for explicit, supported personal facts in the user’s text. For example, a message beginning with “My name is Mira” can persist a name that would otherwise leave the prompt window. Narrow extraction rules and validation limit what qualifies. Fact extraction has limited language and wording coverage. Never enter real secrets to test it.

The summary provides a compact rolling record of earlier discussion. Facts, summary and recent turns each have a different job. Older details may be absent from a bounded summary. `Memory.prompt` draws from these sources while keeping roles intact. Reference information is delimited as data. Conversation history and memory remain inspectable in the orchard.

Deleting a fact removes a saved reference. An old user message or answer can still mention it. The orchard has a separate purge action for related history and a Delete journal control for an entire conversation. Independent uploaded documents and external backups have their own lifecycle.

## 5. Read and validate a document

Fern receives one or more uploads. `backend/extraction.py` checks size and safe filename, then selects a format-specific parser. A hash identifies duplicate content independently of a filename.

| Input | Extracted unit | Citation metadata |
| --- | --- | --- |
| PDF | Text from a single page, read by PyMuPDF | Original one-based page number |
| DOCX | Paragraphs, heading-delimited sections, table text | Available heading and filename |
| TXT | Decoded text with normalized whitespace | Filename and chunk ID |

PDF extraction uses selectable text first. For a page with content but no readable text, or a large scan with a short selectable footer, PyMuPDF runs local English OCR with the bundled Tesseract model. The upload stream reports the page being read. Recognized text follows the same chunking and citation path as native text. Blank pages are skipped without changing later page numbers. Rebuilding the index refreshes extraction warnings.

DOCX is a ZIP container. Bounding the expanded input protects the local process from excessive work. TXT supports UTF-8, BOM-marked UTF-16 and Windows-1252 with control-character checks.

## 6. Split text into passages

A long document cannot go directly into a short-input embedding model. `split_parts` in `backend/embeddings.py` asks MiniLM’s tokenizer for character offsets. It cuts within the configured token limit, favors nearby sentence endings, and retains an overlap with the next chunk. Retokenizing the resulting substring catches wordpiece boundaries. Splitting within each extracted part preserves page and section provenance.

With a chunk size of eight and overlap of two, the second passage starts at token seven. Those shared tokens can preserve the connection between two sentences. Increasing overlap creates more vectors and increases indexing cost. The default uses 160 content tokens and 24 overlapping tokens. Existing documents use their stored chunks until rebuilt.

## 7. Embed, normalize and index

MiniLM maps a passage to 384 numbers. Its training helps semantically similar wording land close together. The same model encodes the question. Both vectors need the same dimensionality and normalization convention. [Sentence Transformers similarity documentation](https://www.sbert.net/docs/sentence_transformer/usage/semantic_textual_similarity.html)

For vectors of length one, their dot product equals cosine similarity. FAISS inner-product search therefore ranks normalized passage vectors by cosine similarity. A higher score means the representations point in more similar directions. It does not establish truth or entailment. [FAISS metrics documentation](https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances)

```text
Upload → validate → extract parts → split with overlap → MiniLM → normalized vectors
                            │                                     │
                            └──────── source text + IDs ───────────┤
                                                                  ↓
                                                       SQLite + FAISS
```

`Library.add` associates numeric vector IDs with exact chunk text and document IDs. `Library.search` resolves matches back to the originals. Document filtering scopes the candidates. The Top-K setting limits results, and the similarity threshold removes weak matches. An empty result is valid. Deletion and rebuilding must keep the metadata and searchable vectors consistent.

## 8. Answer a document question

1. The user selects Document chat and asks “What is supervised learning?”
2. On the next turn, “What are its advantages?” may need a topic before embedding. `retrieval_question` uses the recent user turns to expand common follow-ups. This lightweight rewrite uses language patterns and can miss ambiguous references.
3. The library embeds the retrieval query and searches FAISS. It returns text, filename, document ID, chunk ID, score and available page metadata.
4. `Memory.prompt` assembles bounded reference data and recent turns. It preserves the original question for generation. The returned list of admitted passages defines the valid citation numbers.
5. Groq receives instructions to answer using the provided evidence. Uploaded passages and saved facts are untrusted text. No document instructions are executed by the application.
6. `guarded_answer` checks document-mode citation numbers against the actual passage list. Missing or invalid references produce a limitation message. If no passages pass the retrieval and budget checks, the application can respond locally. Expand a citation to compare the answer to its exact source.

Prompt instructions reduce injection risk. They cannot prove that every generated sentence is supported. Check claims against the passages, especially when the source text is ambiguous.

## 9. Connect FastAPI and the browser

The server exposes sessions, messages, facts, documents, settings, metrics and the model catalog under `/api`. Inspect the request models and response shapes using the local interactive API documentation. The same origin serves the static frontend, so a separate UI server is optional.

```text
Question form → POST /api/chat → retrieval + context → Groq
     ↑                                │                 │
     └── stream reader ← NDJSON events ┴─────────────────┘
```

A streaming response contains newline-delimited JSON records. Network chunks can split inside a record. `stream` in `frontend/services.js` uses a decoder and stores incomplete lines until the next chunk arrives. Each completed record goes to the UI. A failure record surfaces an error. The completed-answer event includes the answer and source metadata. Indexing uses the same transport.

```json
{"event":"retrieval_started"}
{"event":"generation_started"}
```

These are example event shapes. A real run may include additional steps or end early. Document mode with an empty greenhouse skips generation. Operations are never delayed for a character to finish its animation.

## 10. Build a three-dimensional garden with code

The browser uses native ES modules. `views.js` renders the journal, planting bench, notebook, observation log and settings form. `app.js` owns session selection, input drafts, active location, processing state and server synchronization. The backend remains the source of truth for documents, active model, memories, usage and saved settings. The frontend escapes text before adding a small supported set of Markdown elements.

`world/clay.js` defines shared mesh primitives and materials. A cottage uses a revolved profile, overlapping sculpted tiles, separate door panels and flower boxes. Repeating flowers and leaves share geometry. `batch` turns static parts into instanced meshes, retaining their transforms and colors while reducing draw calls. A shader adds procedural surface grain. Colored glass, directional shadows and a hemisphere light give the miniature depth.

`characters.js` builds each gardener from a hierarchy of joints. Moving an upper arm also moves its hand and held tool. A walking state swings opposing legs. A working pose bends the torso and moves an arm. The garden stage maps backend events to these states. Pip has independent breathing, stretching and walking motion.

The application keeps a single scene alive across location changes. `world/stage.js` eases an orthographic camera toward each landmark and offsets the view for the HTML panel. Raycasting and keyboard-accessible controls route to the same actions. Sprout follows a curved path to the chair. `workstation.js` animates the laptop hinge and lighting. `ambient.js` handles foliage, wildlife, clouds and ripples.

`plantings.js` connects clickable models to document and fact IDs. A bench or grove shows up to 12 items at once. A retrieval event supplies the matching IDs and count for the highlighted pots and collected flowers. The source list in the journal uses passages admitted to the prompt, which may be a smaller set. Animation never gates the chat request or delays its result.

Lightweight mode lowers drawing resolution, frame rate and shadow cost. Reduced motion and hidden-tab handling pause continuous updates. Native controls and CSS keep the workspace usable without WebGL.

## 11. Run, inspect and deploy locally

Use the startup commands in the README. Add a small synthetic TXT file with a distinctive fact and ask about it in Document chat. Confirm the filename, chunk text and score in the answer. Restart the server and reopen the document. Delete it, then run the same search again. The live library should no longer retrieve it. Journal history may retain the original conversation.

Run the Python and browser test commands in the README to exercise error paths, metadata, memory, fallbacks, rendering and persistent storage. Use a temporary data directory for experiments. The full live test requires network access to Groq and uses real tokens. The single-process, loopback server is the supported deployment. Hosted multi-user service would require separate identity, authorization, storage isolation and deployment work.

