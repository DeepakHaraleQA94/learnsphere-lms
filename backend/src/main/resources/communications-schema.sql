CREATE TABLE IF NOT EXISTS chat_conversations (
  id VARCHAR(36) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  conversation_type VARCHAR(16) NOT NULL,
  title VARCHAR(160) NOT NULL,
  created_by VARCHAR(64) NOT NULL,
  latest_message VARCHAR(280) NOT NULL DEFAULT '',
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  INDEX idx_chat_tenant_updated (institute_id, updated_at)
);

CREATE TABLE IF NOT EXISTS chat_participants (
  conversation_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  display_name VARCHAR(200) NOT NULL,
  participant_role VARCHAR(32) NOT NULL,
  last_read_at TIMESTAMP(3) NULL,
  PRIMARY KEY (conversation_id, user_id),
  INDEX idx_chat_participant_user (user_id, conversation_id),
  CONSTRAINT fk_chat_participant_conversation
    FOREIGN KEY (conversation_id) REFERENCES chat_conversations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id VARCHAR(36) PRIMARY KEY,
  conversation_id VARCHAR(36) NOT NULL,
  sender_id VARCHAR(64) NOT NULL,
  sender_name VARCHAR(200) NOT NULL,
  body VARCHAR(4000) NOT NULL,
  sent_at TIMESTAMP(3) NOT NULL,
  INDEX idx_chat_message_history (conversation_id, sent_at),
  CONSTRAINT fk_chat_message_conversation
    FOREIGN KEY (conversation_id) REFERENCES chat_conversations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS forum_posts (
  id VARCHAR(36) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  category VARCHAR(32) NOT NULL,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  author_id VARCHAR(64) NOT NULL,
  author_name VARCHAR(200) NOT NULL,
  author_role VARCHAR(32) NOT NULL,
  status VARCHAR(16) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  INDEX idx_forum_tenant_updated (institute_id, status, updated_at)
);

CREATE TABLE IF NOT EXISTS forum_replies (
  id VARCHAR(36) PRIMARY KEY,
  post_id VARCHAR(36) NOT NULL,
  author_id VARCHAR(64) NOT NULL,
  author_name VARCHAR(200) NOT NULL,
  author_role VARCHAR(32) NOT NULL,
  body VARCHAR(4000) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  INDEX idx_forum_reply_history (post_id, created_at),
  CONSTRAINT fk_forum_reply_post
    FOREIGN KEY (post_id) REFERENCES forum_posts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS community_job_posts (
  id VARCHAR(36) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  company_name VARCHAR(160) NOT NULL,
  job_title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  location VARCHAR(160) NOT NULL,
  work_mode VARCHAR(16) NOT NULL,
  employment_type VARCHAR(24) NOT NULL,
  experience_required VARCHAR(80) NOT NULL,
  salary_range VARCHAR(100) NOT NULL,
  required_technologies VARCHAR(1000) NOT NULL,
  deadline DATE NOT NULL,
  vacancies INT NOT NULL,
  eligibility_criteria VARCHAR(1000) NOT NULL,
  application_instructions VARCHAR(1000) NOT NULL,
  posted_by_id VARCHAR(64) NOT NULL,
  posted_by_name VARCHAR(200) NOT NULL,
  approval_status VARCHAR(24) NOT NULL,
  posted_at TIMESTAMP(3) NOT NULL,
  INDEX idx_community_jobs_tenant_status (institute_id, approval_status, posted_at)
);

CREATE TABLE IF NOT EXISTS community_job_applications (
  id VARCHAR(36) PRIMARY KEY,
  job_id VARCHAR(36) NOT NULL,
  applicant_id VARCHAR(64) NOT NULL,
  student_name VARCHAR(200) NOT NULL,
  student_email VARCHAR(190) NOT NULL,
  institute_id VARCHAR(64) NOT NULL,
  resume_file_name VARCHAR(255) NOT NULL,
  cover_note VARCHAR(2000) NOT NULL DEFAULT '',
  status VARCHAR(24) NOT NULL DEFAULT 'APPLIED',
  applied_at TIMESTAMP(3) NOT NULL,
  UNIQUE KEY uq_community_job_applicant (job_id, applicant_id),
  INDEX idx_community_applicant (applicant_id, applied_at),
  CONSTRAINT fk_community_application_job
    FOREIGN KEY (job_id) REFERENCES community_job_posts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS classroom_sessions (
  class_id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  course_id VARCHAR(64) NOT NULL,
  course_name VARCHAR(200) NOT NULL,
  topic VARCHAR(200) NOT NULL,
  batch_name VARCHAR(120) NOT NULL,
  tutor_id VARCHAR(64) NOT NULL,
  class_date DATE NOT NULL,
  class_time VARCHAR(8) NOT NULL,
  duration_minutes INT NOT NULL,
  class_status VARCHAR(16) NOT NULL DEFAULT 'Scheduled',
  recording_id VARCHAR(36) NULL,
  egress_id VARCHAR(64) NULL,
  recording_object_key VARCHAR(512) NULL,
  recording_state VARCHAR(16) NOT NULL DEFAULT 'NONE',
  created_at TIMESTAMP(3) NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL,
  INDEX idx_classroom_tenant_date (institute_id, class_date, class_time),
  INDEX idx_classroom_tutor (tutor_id, class_date)
);
