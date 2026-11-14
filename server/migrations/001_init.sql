CREATE TABLE paper (
    id TEXT PRIMARY KEY,
    title TEXT,
    authors TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT(datetime('now'))
);

-- extractions com alguns metadados opcionais do app tipo APP_VERSION e MODEL
CREATE TABLE analysis_run (
    id INTEGER PRIMARY KEY,
    paper_id TEXT NOT NULL REFERENCES paper(id) ON DELETE CASCADE,
    review_type TEXT NOT NULL,
    schema_hash TEXT NOT NULL,
    app_version TEXT,
    model TEXT,
    prompt_version TEXT,
    status TEXT NOT NULL DEFAULT 'ok' CHECK (
        status IN ('ok', 'partial', 'error')
    ),
    error_message TEXT,
    started_at TEXT NOT NULL DEFAULT(datetime('now')),
    finished_at TEXT
);

CREATE INDEX idx_analysis_run_paper ON analysis_run (paper_id);

CREATE INDEX idx_analysis_run_type ON analysis_run (review_type);

CREATE TABLE analysis_field (
    id INTEGER PRIMARY KEY,
    run_id INTEGER NOT NULL REFERENCES analysis_run (id) ON DELETE CASCADE,
    logical_name TEXT NOT NULL,
    value_text TEXT,
    value_json TEXT,
    source TEXT,
    confidence REAL,
    UNIQUE (run_id, logical_name)
);

CREATE INDEX idx_analysis_field_run ON analysis_field (run_id);

CREATE TABLE analysis_raw_log (
    id INTEGER PRIMARY KEY,
    run_id INTEGER NOT NULL REFERENCES analysis_run (id) ON DELETE CASCADE,
    raw_request TEXT,
    raw_response TEXT,
    created_at TEXT NOT NULL DEFAULT(datetime('now'))
);

-- CHAT
CREATE TABLE chat_thread (
    id INTEGER PRIMARY KEY,
    title TEXT,
    created_at TEXT NOT NULL DEFAULT(datetime('now')),
    updated_at TEXT NOT NULL DEFAULT(datetime('now')),
    archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1))
);

CREATE INDEX idx_chat_thread_updated ON chat_thread (updated_at DESC);

CREATE TABLE chat_message (
    id INTEGER PRIMARY KEY,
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
    -- metadados opcionais
    model TEXT,
    prompt_tokens INTEGER,
    completion_tokens INTEGER,
    tool_name TEXT,
    tool_call_id TEXT,
    created_at TEXT NOT NULL DEFAULT(datetime('now'))
);

CREATE INDEX idx_chat_message_thread ON chat_message (thread_id, id);

CREATE TABLE chat_thread_paper (
    thread_id INTEGER NOT NULL REFERENCES chat_thread (id) ON DELETE CASCADE,
    paper_id TEXT NOT NULL REFERENCES paper(id) ON DELETE CASCADE,
    run_id INTEGER REFERENCES analysis_run (id) ON DELETE SET NULL,
    PRIMARY KEY (thread_id, paper_id)
);

CREATE INDEX idx_ctp_paper ON chat_thread_paper (paper_id);

CREATE TABLE chat_thread_meta (
    thread_id INTEGER NOT NULL REFERENCES chat_thread (id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    value TEXT,
    PRIMARY KEY (thread_id, key)
);