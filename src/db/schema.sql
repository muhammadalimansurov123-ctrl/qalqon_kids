-- QALQON KIDS — PostgreSQL Schema Specification (Demo Adapter Blueprint)
-- Child Identity Management & Protection Platform
-- Note: In this demo environment without live Cloud SQL credentials,
-- /src/server/store.ts implements an in-memory relational demo adapter
-- mirroring these exact tables, foreign keys, and constraints.

CREATE TABLE IF NOT EXISTS roles (
  code VARCHAR(40) PRIMARY KEY,
  display_name_uz VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  is_system BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS institutions (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(32) NOT NULL CHECK (type IN ('SCHOOL', 'LAW_ENFORCEMENT', 'OVERSIGHT')),
  region VARCHAR(120) NOT NULL,
  address VARCHAR(255) NOT NULL,
  director_name VARCHAR(140) NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('ACTIVE', 'INACTIVE')) DEFAULT 'ACTIVE',
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  uid VARCHAR(64) UNIQUE NOT NULL,
  full_name VARCHAR(140) NOT NULL,
  email VARCHAR(180) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(40) NOT NULL REFERENCES roles(code),
  institution_id VARCHAR(64) REFERENCES institutions(id) ON DELETE SET NULL,
  department VARCHAR(140) NOT NULL,
  status VARCHAR(24) NOT NULL CHECK (status IN ('ACTIVE', 'SUSPENDED', 'PENDING')) DEFAULT 'ACTIVE',
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_institution ON users(institution_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_code VARCHAR(40) PRIMARY KEY REFERENCES roles(code) ON DELETE CASCADE,
  can_manage_students BOOLEAN NOT NULL DEFAULT FALSE,
  can_view_own_school_only BOOLEAN NOT NULL DEFAULT TRUE,
  can_create_inquiries BOOLEAN NOT NULL DEFAULT FALSE,
  can_view_student_with_inquiry BOOLEAN NOT NULL DEFAULT FALSE,
  can_run_demo_face_analysis BOOLEAN NOT NULL DEFAULT FALSE,
  can_manage_institutions BOOLEAN NOT NULL DEFAULT FALSE,
  can_manage_users BOOLEAN NOT NULL DEFAULT FALSE,
  can_view_audit_logs BOOLEAN NOT NULL DEFAULT FALSE,
  can_export_reports BOOLEAN NOT NULL DEFAULT FALSE,
  can_edit_settings BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_profiles (
  id VARCHAR(64) PRIMARY KEY,
  student_code VARCHAR(40) UNIQUE NOT NULL,
  full_name VARCHAR(140) NOT NULL,
  date_of_birth DATE NOT NULL,
  institution_id VARCHAR(64) NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
  class_name VARCHAR(40) NOT NULL,
  guardian_contact VARCHAR(160) NOT NULL,
  photo_url TEXT,
  photo_doc_id VARCHAR(64),
  status VARCHAR(24) NOT NULL CHECK (status IN ('ACTIVE', 'PENDING_REVIEW', 'ARCHIVED')) DEFAULT 'ACTIVE',
  notes TEXT DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_uid VARCHAR(64) NOT NULL REFERENCES users(uid),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_profiles_institution ON student_profiles(institution_id);
CREATE INDEX IF NOT EXISTS idx_student_profiles_code ON student_profiles(student_code);
CREATE INDEX IF NOT EXISTS idx_student_profiles_status ON student_profiles(status);

CREATE TABLE IF NOT EXISTS student_documents (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) REFERENCES student_profiles(id) ON DELETE CASCADE,
  institution_id VARCHAR(64) REFERENCES institutions(id) ON DELETE SET NULL,
  inquiry_id VARCHAR(64),
  file_name VARCHAR(200) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0),
  document_type VARCHAR(40) NOT NULL,
  review_status VARCHAR(32) NOT NULL CHECK (review_status IN ('AWAITING_REVIEW', 'REVIEWED', 'FLAGGED', 'ARCHIVED')),
  storage_ref TEXT NOT NULL,
  retention_until DATE NOT NULL,
  uploaded_by_uid VARCHAR(64) NOT NULL REFERENCES users(uid),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_docs_student ON student_documents(student_id);
CREATE INDEX IF NOT EXISTS idx_student_docs_inst ON student_documents(institution_id);

CREATE TABLE IF NOT EXISTS incident_inquiries (
  id VARCHAR(64) PRIMARY KEY,
  incident_ref VARCHAR(40) UNIQUE NOT NULL,
  legal_auth_number VARCHAR(80) NOT NULL,
  purpose VARCHAR(300) NOT NULL,
  description TEXT NOT NULL,
  incident_date DATE NOT NULL,
  status VARCHAR(32) NOT NULL CHECK (
    status IN ('NEW', 'UNDER_REVIEW', 'WAITING_FOR_INFORMATION', 'COMPLETED', 'CLOSED')
  ) DEFAULT 'NEW',
  institution_id VARCHAR(64) REFERENCES institutions(id) ON DELETE SET NULL,
  authorized_student_id VARCHAR(64) REFERENCES student_profiles(id) ON DELETE SET NULL,
  test_image_doc_id VARCHAR(64),
  assigned_officer_uid VARCHAR(64) NOT NULL REFERENCES users(uid),
  created_by_uid VARCHAR(64) NOT NULL REFERENCES users(uid),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_officer ON incident_inquiries(assigned_officer_uid);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON incident_inquiries(status);

CREATE TABLE IF NOT EXISTS inquiry_reviews (
  id VARCHAR(64) PRIMARY KEY,
  inquiry_id VARCHAR(64) NOT NULL REFERENCES incident_inquiries(id) ON DELETE CASCADE,
  reviewer_uid VARCHAR(64) NOT NULL REFERENCES users(uid),
  decision VARCHAR(40) NOT NULL CHECK (
    decision IN ('APPROVED_FOR_CLOSURE', 'REQUEST_ADDITIONAL_INFO', 'CONFIRMED_MATCH_DEMO', 'NO_MATCH_DEMO', 'NOTE_ONLY')
  ),
  notes TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiry_reviews_inquiry ON inquiry_reviews(inquiry_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  event_type VARCHAR(64) NOT NULL,
  actor_uid VARCHAR(64) NOT NULL,
  actor_name VARCHAR(140) NOT NULL,
  actor_role VARCHAR(40) NOT NULL,
  related_record_id VARCHAR(64),
  related_record_type VARCHAR(64),
  access_purpose VARCHAR(300),
  description TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_event ON audit_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_uid);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS system_settings (
  id VARCHAR(32) PRIMARY KEY,
  retention_days INTEGER NOT NULL CHECK (retention_days BETWEEN 30 AND 3650),
  max_upload_size_mb INTEGER NOT NULL CHECK (max_upload_size_mb BETWEEN 1 AND 25),
  require_two_factor_for_admins BOOLEAN NOT NULL DEFAULT FALSE,
  require_legal_auth_ref BOOLEAN NOT NULL DEFAULT TRUE,
  session_timeout_minutes INTEGER NOT NULL CHECK (session_timeout_minutes BETWEEN 5 AND 480),
  privacy_notice_text TEXT NOT NULL,
  updated_by_uid VARCHAR(64) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
