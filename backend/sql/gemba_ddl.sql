-- Gemba 数字化 DDL 简案（MySQL）

CREATE TABLE gemba_session (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    initiator_id VARCHAR(50) NOT NULL,
    initiator_name VARCHAR(100) NOT NULL,
    department_id VARCHAR(50) NOT NULL,
    department_name VARCHAR(100) NOT NULL,
    initiate_date DATE NOT NULL,
    themes JSON,
    participants JSON,
    area VARCHAR(255) NOT NULL,
    status VARCHAR(20) DEFAULT 'INITIATED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE gemba_issue (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id BIGINT NOT NULL,
    description TEXT NOT NULL,
    issue_type VARCHAR(50) DEFAULT '其他',
    evidence_urls JSON,
    owner_id VARCHAR(50) NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    deadline DATE,
    status VARCHAR(20) DEFAULT 'TODO',
    is_escalated BOOLEAN DEFAULT FALSE,
    change_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES gemba_session(id)
);

CREATE TABLE gemba_tracking (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    rectification_evidence_urls JSON,
    escalation_note TEXT,
    escalated_to VARCHAR(100),
    follow_up_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (issue_id) REFERENCES gemba_issue(id)
);

-- 与系统设计.md 中 gemba_task 表可合并或映射 owner_id/status 字段
