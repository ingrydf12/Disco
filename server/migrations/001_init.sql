CREATE TABLE IF NOT EXISTS paper (
    id TEXT PRIMARY KEY,
    title TEXT,
    authors_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(authors_json)),
    year INTEGER,
    source_filename TEXT,
    extracted_text TEXT,
    page_count INTEGER,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_paper_created ON paper (created_at DESC);

-- ANÁLISE
CREATE TABLE IF NOT EXISTS analysis_run (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paper_id TEXT NOT NULL REFERENCES paper (id) ON DELETE CASCADE,
    review_type TEXT NOT NULL CHECK (
        review_type IN (
            'narrative',
            'integrative',
            'systematic'
        )
    ),
    schema_hash TEXT NOT NULL,
    app_version TEXT,
    model TEXT,
    prompt_version TEXT,
    status TEXT NOT NULL DEFAULT 'ok' CHECK (
        status IN ('ok', 'partial', 'error')
    ),
    
    result_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(result_json)),
    error_message TEXT,
    duration_ms INTEGER, -- métrica de eficiência energética/desempenho
    started_at TEXT NOT NULL DEFAULT(
        strftime ('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),
    finished_at TEXT
);

-- cache
DROP INDEX IF EXISTS idx_analysis_cache;
CREATE INDEX IF NOT EXISTS idx_analysis_cache ON analysis_run (
    paper_id,
    review_type,
    schema_hash,
    model,
    status,
    finished_at DESC
);

-- paper entity para grafo
CREATE TABLE IF NOT EXISTS paper_graph_entity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id INTEGER NOT NULL REFERENCES analysis_run (id) ON DELETE CASCADE,
    paper_id TEXT NOT NULL REFERENCES paper (id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL CHECK (
        entity_type IN (
            'dataset',
            'concept',
            'foundational_work',
            'author'
        )
    ),
    normalized_value TEXT NOT NULL,
    display_value TEXT NOT NULL,
    UNIQUE (
        run_id,
        entity_type,
        normalized_value
    )
);

CREATE INDEX IF NOT EXISTS idx_graph_entity_lookup ON paper_graph_entity (entity_type, normalized_value);

CREATE INDEX IF NOT EXISTS idx_graph_entity_paper ON paper_graph_entity (paper_id);

-- Log
CREATE TABLE IF NOT EXISTS analysis_raw_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id INTEGER NOT NULL REFERENCES analysis_run (id) ON DELETE CASCADE,
    raw_response TEXT,
    validation_errors TEXT,
    created_at TEXT NOT NULL DEFAULT(
        strftime ('%Y-%m-%dT%H:%M:%fZ', 'now')
    )
);

-- Chat
CREATE TABLE IF NOT EXISTS chat_thread (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    review_type TEXT NOT NULL DEFAULT 'narrative' CHECK (
        review_type IN (
            'narrative',
            'integrative',
            'systematic'
        )
    ),
    meta_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(meta_json)),
    archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT(
        strftime ('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),
    updated_at TEXT NOT NULL DEFAULT(
        strftime ('%Y-%m-%dT%H:%M:%fZ', 'now')
    )
);

CREATE INDEX IF NOT EXISTS idx_chat_thread_active ON chat_thread (archived, updated_at DESC);

CREATE TABLE IF NOT EXISTS chat_message (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    thread_id INTEGER NOT NULL REFERENCES chat_thread (id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (
        role IN (
            'system',
            'user',
            'assistant',
            'tool'
        )
    ),
    content TEXT NOT NULL DEFAULT '',
    model TEXT,
    prompt_tokens INTEGER,
    completion_tokens INTEGER,
    latency_ms INTEGER,
    from_cache INTEGER NOT NULL DEFAULT 0 CHECK (from_cache IN (0, 1)),
    tool_name TEXT,
    tool_call_id TEXT,
    created_at TEXT NOT NULL DEFAULT(
        strftime ('%Y-%m-%dT%H:%M:%fZ', 'now')
    )
);

CREATE INDEX IF NOT EXISTS idx_chat_message_thread ON chat_message (thread_id, id);

-- grupos de analise e artigo rel
CREATE TABLE IF NOT EXISTS chat_thread_paper (
    thread_id INTEGER NOT NULL REFERENCES chat_thread (id) ON DELETE CASCADE,
    paper_id TEXT NOT NULL REFERENCES paper (id) ON DELETE CASCADE,
    run_id INTEGER REFERENCES analysis_run (id) ON DELETE SET NULL,
    added_at TEXT NOT NULL DEFAULT(
        strftime ('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),
    PRIMARY KEY (thread_id, paper_id)
);

CREATE INDEX IF NOT EXISTS idx_ctp_paper ON chat_thread_paper (paper_id);

CREATE TRIGGER IF NOT EXISTS trg_chat_message_touch_thread
AFTER INSERT ON chat_message
BEGIN
    UPDATE chat_thread
    SET updated_at = NEW.created_at
    WHERE id = NEW.thread_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_ctp_touch_thread_insert
AFTER INSERT ON chat_thread_paper
BEGIN
    UPDATE chat_thread
    SET updated_at = NEW.added_at
    WHERE id = NEW.thread_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_ctp_touch_thread_update
AFTER UPDATE OF run_id, added_at ON chat_thread_paper
BEGIN
    UPDATE chat_thread
    SET updated_at = NEW.added_at
    WHERE id = NEW.thread_id;
END;