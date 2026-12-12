-- ============================================================================
-- IntelSkill LMS — Shared-Schema Multi-Tenant MySQL Database Schema (PRD v1.0)
-- Unified Accounts + Institute Tenants + CodeLab + AI Interview + Career ATS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Identity and Role Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  institute_code VARCHAR(32) NOT NULL DEFAULT 'INDEPENDENT',
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  username VARCHAR(100) NOT NULL UNIQUE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  mobile VARCHAR(32),
  avatar_url VARCHAR(500),
  account_type ENUM('INDEPENDENT', 'INSTITUTE_LINKED') NOT NULL DEFAULT 'INDEPENDENT',
  status ENUM('Active', 'Inactive', 'Pending', 'Suspended') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code ENUM('SUPER_ADMIN', 'INSTITUTE_ADMIN', 'TUTOR', 'STUDENT') NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id VARCHAR(64) NOT NULL,
  role_id INT NOT NULL,
  PRIMARY KEY (user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INT NOT NULL,
  permission_id INT NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_sessions (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  jwt_token_id VARCHAR(128) NOT NULL,
  active_context_id VARCHAR(64) NOT NULL DEFAULT 'INDEPENDENT',
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS institutes (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(100),
  email VARCHAR(190) NOT NULL,
  mobile VARCHAR(32),
  city VARCHAR(100),
  state VARCHAR(100),
  admin_name VARCHAR(150),
  admin_email VARCHAR(190),
  plan VARCHAR(64) DEFAULT 'Standard',
  student_quota INT DEFAULT 1000,
  tutor_quota INT DEFAULT 50,
  status ENUM('Active', 'Inactive', 'Pending', 'Suspended') NOT NULL DEFAULT 'Pending',
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_invitations (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  email VARCHAR(190) NOT NULL,
  role_in_institute ENUM('STUDENT', 'TUTOR') NOT NULL,
  department_id VARCHAR(64),
  batch_id VARCHAR(64),
  invite_token VARCHAR(128) NOT NULL UNIQUE,
  status ENUM('Pending', 'Accepted', 'Declined', 'Expired') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (institute_id) REFERENCES institutes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64),
  actor_id VARCHAR(64) NOT NULL,
  actor_role VARCHAR(40) NOT NULL,
  action VARCHAR(100) NOT NULL,
  target VARCHAR(255) NOT NULL,
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_tenant (institute_id, created_at)
);

-- ----------------------------------------------------------------------------
-- 2. Institute Tenant Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS institute_members (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  role_in_institute ENUM('INSTITUTE_ADMIN', 'TUTOR', 'STUDENT') NOT NULL,
  status ENUM('Active', 'Invited', 'Pending', 'Suspended') NOT NULL DEFAULT 'Active',
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_inst_user_role (institute_id, user_id, role_in_institute),
  FOREIGN KEY (institute_id) REFERENCES institutes(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS institute_settings (
  institute_id VARCHAR(64) PRIMARY KEY,
  allow_tutor_course_creation BOOLEAN DEFAULT TRUE,
  allow_student_mock_tests BOOLEAN DEFAULT TRUE,
  default_late_policy VARCHAR(64) DEFAULT 'Allowed with 10% Penalty',
  FOREIGN KEY (institute_id) REFERENCES institutes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS departments (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(150) NOT NULL,
  head_of_department VARCHAR(150),
  FOREIGN KEY (institute_id) REFERENCES institutes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS academic_years (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  label VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (institute_id) REFERENCES institutes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS batches (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  owner_tutor_id VARCHAR(64),
  department_id VARCHAR(64),
  academic_year_id VARCHAR(64),
  academic_year_label VARCHAR(50),
  name VARCHAR(100) NOT NULL,
  status ENUM('Active', 'Completed') DEFAULT 'Active',
  FOREIGN KEY (institute_id) REFERENCES institutes(id) ON DELETE CASCADE,
  CONSTRAINT fk_batches_owner_tutor FOREIGN KEY (owner_tutor_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 3. Student and Tutor Profiles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_profiles (
  user_id VARCHAR(64) PRIMARY KEY,
  qualification VARCHAR(150),
  college_name VARCHAR(200),
  department VARCHAR(150),
  skills_json JSON,
  github_url VARCHAR(255),
  linkedin_url VARCHAR(255),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_academic_details (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  institute_id VARCHAR(64),
  batch_id VARCHAR(64),
  cgpa DECIMAL(4,2),
  graduation_year INT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS individual_tutor_students (
  tutor_id VARCHAR(64) NOT NULL,
  student_id VARCHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tutor_id, student_id),
  FOREIGN KEY (tutor_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tutor_profiles (
  user_id VARCHAR(64) PRIMARY KEY,
  qualification VARCHAR(150),
  specialization VARCHAR(200),
  experience_years VARCHAR(64),
  skills_json JSON,
  technologies_json JSON,
  resume_url VARCHAR(500),
  github_url VARCHAR(255),
  linkedin_url VARCHAR(255),
  portfolio_url VARCHAR(255),
  availability VARCHAR(150),
  verified BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tutor_qualifications (
  id VARCHAR(64) PRIMARY KEY,
  tutor_id VARCHAR(64) NOT NULL,
  degree VARCHAR(150) NOT NULL,
  institution VARCHAR(200),
  year_completed INT,
  FOREIGN KEY (tutor_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tutor_experience (
  id VARCHAR(64) PRIMARY KEY,
  tutor_id VARCHAR(64) NOT NULL,
  organization VARCHAR(200) NOT NULL,
  role_title VARCHAR(150) NOT NULL,
  duration VARCHAR(100),
  FOREIGN KEY (tutor_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tutor_assignments (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64) NOT NULL,
  tutor_id VARCHAR(64) NOT NULL,
  batch_id VARCHAR(64),
  subject_name VARCHAR(150),
  FOREIGN KEY (institute_id) REFERENCES institutes(id) ON DELETE CASCADE,
  FOREIGN KEY (tutor_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 4. Course and Live Class Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS courses (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64),
  owner_context ENUM('PLATFORM', 'INSTITUTE', 'INDEPENDENT') NOT NULL DEFAULT 'INSTITUTE',
  owner_user_id VARCHAR(64),
  code VARCHAR(50) NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  learning_objectives TEXT,
  category VARCHAR(100),
  duration VARCHAR(64),
  level VARCHAR(64),
  thumbnail_url VARCHAR(500),
  status ENUM('Active', 'Archived', 'Draft') DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS course_modules (
  id VARCHAR(64) PRIMARY KEY,
  course_id VARCHAR(64) NOT NULL,
  module_order INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lessons (
  id VARCHAR(64) PRIMARY KEY,
  module_id VARCHAR(64) NOT NULL,
  lesson_order INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  video_url VARCHAR(500),
  duration_minutes INT DEFAULT 30,
  FOREIGN KEY (module_id) REFERENCES course_modules(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lesson_resources (
  id VARCHAR(64) PRIMARY KEY,
  lesson_id VARCHAR(64) NOT NULL,
  title VARCHAR(200) NOT NULL,
  file_type ENUM('PDF', 'DOCX', 'PPT', 'VIDEO', 'ZIP', 'LINK') NOT NULL,
  resource_url VARCHAR(500) NOT NULL,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS study_materials (
  id VARCHAR(64) PRIMARY KEY,
  institute_code VARCHAR(32) NOT NULL,
  batch_name VARCHAR(100),
  course_id VARCHAR(64) NOT NULL,
  module_name VARCHAR(200) NOT NULL,
  topic_name VARCHAR(200) NOT NULL,
  title VARCHAR(200) NOT NULL,
  file_type ENUM('PDF', 'DOCX', 'PPT', 'VIDEO', 'ZIP', 'LINK') NOT NULL,
  file_url VARCHAR(1000) NOT NULL,
  file_size VARCHAR(64) NOT NULL DEFAULT '',
  created_by_id VARCHAR(64),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_material_course (course_id, module_name, topic_name),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS course_offerings (
  id VARCHAR(64) PRIMARY KEY,
  course_id VARCHAR(64) NOT NULL,
  institute_id VARCHAR(64),
  batch_id VARCHAR(64),
  start_date DATE,
  end_date DATE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS enrollments (
  id VARCHAR(64) PRIMARY KEY,
  course_offering_id VARCHAR(64) NOT NULL,
  student_id VARCHAR(64) NOT NULL,
  institute_id VARCHAR(64),
  completion_percent DECIMAL(5,2) DEFAULT 0,
  enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_offering_id) REFERENCES course_offerings(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS course_module_progress (
  student_id VARCHAR(64) NOT NULL,
  course_id VARCHAR(64) NOT NULL,
  module_name VARCHAR(200) NOT NULL,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, course_id, module_name),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS faculty_assignments (
  id VARCHAR(64) PRIMARY KEY,
  course_offering_id VARCHAR(64) NOT NULL,
  tutor_id VARCHAR(64) NOT NULL,
  FOREIGN KEY (course_offering_id) REFERENCES course_offerings(id) ON DELETE CASCADE,
  FOREIGN KEY (tutor_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS meeting_integrations (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64),
  provider ENUM('Google Meet', 'Zoom', 'Microsoft Teams', 'Custom URL') NOT NULL,
  oauth_connected BOOLEAN DEFAULT FALSE,
  config_json JSON
);

CREATE TABLE IF NOT EXISTS live_classes (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64),
  course_id VARCHAR(64) NOT NULL,
  batch_id VARCHAR(64),
  tutor_id VARCHAR(64) NOT NULL,
  topic VARCHAR(255) NOT NULL,
  subject VARCHAR(150),
  scheduled_date DATE NOT NULL,
  start_time VARCHAR(20) NOT NULL,
  end_time VARCHAR(20),
  duration_minutes INT DEFAULT 60,
  meeting_provider ENUM('Google Meet', 'Zoom', 'Microsoft Teams', 'Custom URL', 'LearnSphere Live', 'Recorded') NOT NULL,
  meeting_link VARCHAR(500) NOT NULL DEFAULT '',
  recording_url VARCHAR(500),
  description TEXT,
  resources_json JSON,
  recurring ENUM('None', 'Daily', 'Weekly') DEFAULT 'None',
  status ENUM('Scheduled', 'Live', 'Completed', 'Cancelled', 'Rescheduled') DEFAULT 'Scheduled',
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS class_attendance (
  id VARCHAR(64) PRIMARY KEY,
  live_class_id VARCHAR(64) NOT NULL,
  student_id VARCHAR(64) NOT NULL,
  status ENUM('Present', 'Absent', 'Joined') NOT NULL,
  joined_at TIMESTAMP NULL,
  FOREIGN KEY (live_class_id) REFERENCES live_classes(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 5. Assignment and Examination Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assignments (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64),
  course_id VARCHAR(64) NOT NULL,
  batch_id VARCHAR(64),
  tutor_id VARCHAR(64),
  title VARCHAR(200) NOT NULL,
  topic VARCHAR(200),
  description TEXT,
  attachment_url VARCHAR(1000),
  instructions TEXT,
  submission_type VARCHAR(50) DEFAULT 'GITHUB_REPO',
  evaluation_method VARCHAR(50) DEFAULT 'AI-Assisted + Manual',
  late_policy VARCHAR(64),
  max_marks INT DEFAULT 25,
  start_date DATE,
  due_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id VARCHAR(64) PRIMARY KEY,
  assignment_id VARCHAR(64) NOT NULL,
  student_id VARCHAR(64) NOT NULL,
  submission_type VARCHAR(50) NOT NULL,
  file_url VARCHAR(500),
  file_name VARCHAR(255),
  github_repo_url VARCHAR(500),
  github_commit_pr_url VARCHAR(500),
  external_project_url VARCHAR(500),
  code_content MEDIUMTEXT,
  text_answer TEXT,
  status ENUM('Submitted', 'Graded', 'Pending', 'Resubmission Requested') DEFAULT 'Submitted',
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assignment_evaluations (
  id VARCHAR(64) PRIMARY KEY,
  submission_id VARCHAR(64) NOT NULL,
  evaluator_tutor_id VARCHAR(64),
  ai_advisory_score DECIMAL(5,2),
  ai_feedback_json JSON,
  final_marks DECIMAL(5,2),
  tutor_remarks TEXT,
  evaluated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (submission_id) REFERENCES assignment_submissions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS question_banks (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64),
  course_id VARCHAR(64),
  created_by_id VARCHAR(64),
  topic VARCHAR(100) NOT NULL,
  difficulty ENUM('Beginner', 'Intermediate', 'Advanced') DEFAULT 'Intermediate',
  question_type ENUM('Multiple Choice', 'True/False', 'Coding', 'Short Answer') NOT NULL,
  question_text TEXT NOT NULL,
  options_json JSON,
  correct_option_index INT,
  explanation TEXT,
  marks INT DEFAULT 10
);

CREATE TABLE IF NOT EXISTS exams (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64),
  course_id VARCHAR(64),
  batch_id VARCHAR(64),
  tutor_id VARCHAR(64),
  title VARCHAR(200) NOT NULL,
  category VARCHAR(32) NOT NULL DEFAULT 'Exam',
  technology VARCHAR(120),
  duration_minutes INT DEFAULT 30,
  total_marks INT DEFAULT 50,
  passing_marks INT DEFAULT 25,
  randomize_questions BOOLEAN DEFAULT TRUE,
  negative_marking BOOLEAN DEFAULT FALSE,
  negative_mark_ratio DECIMAL(4,3) DEFAULT 0.250,
  results_published BOOLEAN DEFAULT FALSE,
  start_time DATETIME,
  end_time DATETIME
);

CREATE TABLE IF NOT EXISTS exam_questions (
  exam_id VARCHAR(64) NOT NULL,
  question_id VARCHAR(64) NOT NULL,
  question_order INT NOT NULL,
  PRIMARY KEY (exam_id, question_id),
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES question_banks(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id VARCHAR(64) PRIMARY KEY,
  exam_id VARCHAR(64) NOT NULL,
  student_id VARCHAR(64) NOT NULL,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP NULL,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_answers (
  id VARCHAR(64) PRIMARY KEY,
  attempt_id VARCHAR(64) NOT NULL,
  question_id VARCHAR(64) NOT NULL,
  selected_option_index INT,
  descriptive_answer TEXT,
  marks_awarded DECIMAL(5,2) DEFAULT 0,
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_results (
  id VARCHAR(64) PRIMARY KEY,
  attempt_id VARCHAR(64) NOT NULL UNIQUE,
  total_score DECIMAL(6,2) NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  status ENUM('PASSED', 'FAILED', 'PENDING_EVALUATION') NOT NULL,
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mock_tests (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64),
  technology VARCHAR(100) NOT NULL,
  title VARCHAR(200) NOT NULL,
  duration_minutes INT DEFAULT 20
);

CREATE TABLE IF NOT EXISTS mock_test_attempts (
  id VARCHAR(64) PRIMARY KEY,
  mock_test_id VARCHAR(64),
  student_id VARCHAR(64) NOT NULL,
  technology VARCHAR(100) NOT NULL,
  difficulty VARCHAR(50),
  score DECIMAL(6,2) NOT NULL,
  accuracy DECIMAL(5,2) NOT NULL,
  weak_topics_json JSON,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 6. CodeLab Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS programming_languages (
  code VARCHAR(32) PRIMARY KEY,
  display_name VARCHAR(64) NOT NULL,
  runtime_version VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS coding_topics (
  id VARCHAR(64) PRIMARY KEY,
  language_code VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  FOREIGN KEY (language_code) REFERENCES programming_languages(code) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS coding_questions (
  id VARCHAR(64) PRIMARY KEY,
  language_code VARCHAR(32) NOT NULL,
  topic_id VARCHAR(64),
  title VARCHAR(200) NOT NULL,
  difficulty ENUM('Beginner', 'Intermediate', 'Advanced', 'Interview Level') NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(150),
  input_format TEXT,
  output_format TEXT,
  sample_input TEXT,
  sample_output TEXT,
  starter_templates_json JSON
);

CREATE TABLE IF NOT EXISTS coding_test_cases (
  id VARCHAR(64) PRIMARY KEY,
  question_id VARCHAR(64) NOT NULL,
  input_data TEXT NOT NULL,
  expected_output TEXT NOT NULL,
  is_hidden BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (question_id) REFERENCES coding_questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS code_submissions (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) NOT NULL,
  question_id VARCHAR(64) NOT NULL,
  language_code VARCHAR(32) NOT NULL,
  source_code MEDIUMTEXT NOT NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES coding_questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS code_execution_results (
  id VARCHAR(64) PRIMARY KEY,
  submission_id VARCHAR(64) NOT NULL,
  status ENUM('PASSED', 'FAILED', 'COMPILATION_ERROR', 'TIMEOUT') NOT NULL,
  passed_cases INT DEFAULT 0,
  total_cases INT DEFAULT 0,
  execution_time_ms DECIMAL(8,2),
  memory_kb INT,
  compiler_output TEXT,
  result_json JSON,
  FOREIGN KEY (submission_id) REFERENCES code_submissions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS coding_practice_progress (
  student_id VARCHAR(64) NOT NULL,
  question_id VARCHAR(64) NOT NULL,
  solved BOOLEAN DEFAULT FALSE,
  best_time_ms DECIMAL(8,2),
  PRIMARY KEY (student_id, question_id),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 7. AI Interview Studio Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS interview_templates (
  id VARCHAR(64) PRIMARY KEY,
  job_role VARCHAR(120) NOT NULL,
  interview_type VARCHAR(64) NOT NULL,
  rubric_weights_json JSON NOT NULL
);

CREATE TABLE IF NOT EXISTS interview_sessions (
  id VARCHAR(64) PRIMARY KEY,
  institute_id VARCHAR(64),
  student_id VARCHAR(64) NOT NULL,
  job_role VARCHAR(120) NOT NULL,
  technology VARCHAR(100) NOT NULL,
  experience_level VARCHAR(64),
  difficulty VARCHAR(64),
  mode ENUM('VOICE_AND_TEXT', 'TEXT_ONLY') DEFAULT 'VOICE_AND_TEXT',
  status ENUM('In_Progress', 'Completed') DEFAULT 'In_Progress',
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  session_data_json JSON NULL,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_questions (
  id VARCHAR(64) PRIMARY KEY,
  session_id VARCHAR(64) NOT NULL,
  question_order INT NOT NULL,
  category VARCHAR(40) NOT NULL,
  is_follow_up BOOLEAN DEFAULT FALSE,
  question_text TEXT NOT NULL,
  FOREIGN KEY (session_id) REFERENCES interview_sessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_responses (
  id VARCHAR(64) PRIMARY KEY,
  question_id VARCHAR(64) NOT NULL,
  response_text TEXT,
  audio_transcript TEXT,
  responded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (question_id) REFERENCES interview_questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_evaluations (
  id VARCHAR(64) PRIMARY KEY,
  response_id VARCHAR(64) NOT NULL,
  score DECIMAL(5,2) NOT NULL,
  feedback TEXT,
  FOREIGN KEY (response_id) REFERENCES interview_responses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_reports (
  id VARCHAR(64) PRIMARY KEY,
  session_id VARCHAR(64) NOT NULL UNIQUE,
  technical_score DECIMAL(5,2),
  problem_solving_score DECIMAL(5,2),
  communication_score DECIMAL(5,2),
  confidence_score DECIMAL(5,2),
  practical_score DECIMAL(5,2),
  overall_score DECIMAL(5,2) NOT NULL,
  recommendation VARCHAR(100),
  report_json JSON,
  FOREIGN KEY (session_id) REFERENCES interview_sessions(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 8. Job Portal and ATS Placement Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS companies (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  website VARCHAR(255),
  industry VARCHAR(120)
);

CREATE TABLE IF NOT EXISTS job_openings (
  id VARCHAR(64) PRIMARY KEY,
  company_id VARCHAR(64),
  company_name VARCHAR(200) NOT NULL,
  job_title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100),
  location VARCHAR(150),
  work_mode ENUM('Remote', 'Hybrid', 'On-Site') DEFAULT 'Hybrid',
  employment_type ENUM('Full-Time', 'Internship', 'Contract') DEFAULT 'Full-Time',
  experience_required VARCHAR(100),
  qualification VARCHAR(150),
  required_technologies_json JSON,
  required_skills_json JSON,
  salary_range VARCHAR(100),
  vacancies INT DEFAULT 1,
  deadline DATE,
  eligibility_criteria TEXT,
  status ENUM('Active', 'Closed') DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_resumes (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) NOT NULL,
  title VARCHAR(200) NOT NULL,
  file_url VARCHAR(500) NOT NULL,
  skills_json JSON,
  is_default BOOLEAN DEFAULT FALSE,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS job_applications (
  id VARCHAR(64) PRIMARY KEY,
  job_id VARCHAR(64) NOT NULL,
  student_id VARCHAR(64) NOT NULL,
  institute_id VARCHAR(64),
  resume_id VARCHAR(64),
  match_score DECIMAL(5,2),
  status ENUM('APPLIED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'REJECTED', 'WITHDRAWN', 'ON_HOLD') DEFAULT 'APPLIED',
  interview_date DATETIME,
  recruiter_feedback TEXT,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (job_id) REFERENCES job_openings(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS application_status_history (
  id VARCHAR(64) PRIMARY KEY,
  application_id VARCHAR(64) NOT NULL,
  status VARCHAR(50) NOT NULL,
  note TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (application_id) REFERENCES job_applications(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS placement_records (
  id VARCHAR(64) PRIMARY KEY,
  application_id VARCHAR(64) NOT NULL UNIQUE,
  student_id VARCHAR(64) NOT NULL,
  institute_id VARCHAR(64),
  company_name VARCHAR(200) NOT NULL,
  package_offered VARCHAR(100),
  placed_at DATE,
  FOREIGN KEY (application_id) REFERENCES job_applications(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 9. Notification Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notification_templates (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(100) NOT NULL UNIQUE,
  subject VARCHAR(255) NOT NULL,
  body_template TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64),
  institute_id VARCHAR(64),
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(40) NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id VARCHAR(64) PRIMARY KEY,
  email_enabled BOOLEAN DEFAULT TRUE,
  class_reminders_enabled BOOLEAN DEFAULT TRUE,
  job_alerts_enabled BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
