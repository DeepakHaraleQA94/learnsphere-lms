![alt text](image.png)# Backend setup

The backend uses Java 17, Maven, and MySQL. LMS and communication data is stored in MySQL; do not put database credentials, bootstrap passwords, or signing keys in source control.

Set these environment variables in the shell that starts the backend:

- `MYSQL_URL` — JDBC URL for the `intelskill_lms` database, for example `jdbc:mysql://127.0.0.1:3306/intelskill_lms`. Create the database first and grant the configured account access.
- `MYSQL_USERNAME` and `MYSQL_PASSWORD` — a MySQL account with permission to create/use the application schema and tables
- `JWT_SECRET` — a private random value at least 32 characters long
- `WEBSOCKET_ALLOWED_ORIGINS` — comma-separated trusted frontend origins, such as `http://localhost:3000`
- `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` — optional one-time credentials for creating the first Super Admin in an empty database. The password must be at least 12 characters. The account is created only when the users table is empty; unset these variables after the first successful startup.

Create an empty `intelskill_lms` database and a least-privilege application account before startup. The backend creates its LMS and communication tables on startup. It does not create demo users, institutes, courses, assignments, tests, or other sample records. Start it from this directory with `mvn spring-boot:run`.

For local development, use a persistent MySQL database as above. The legacy H2 `local` profile is temporary-only and is not the supported data store for normal development.

Set `NEXT_PUBLIC_API_URL` in the frontend environment to the backend origin (for example, `http://localhost:8080`), then start the frontend with `npm run dev`. Sign in again after configuring the backend so the browser receives a signed session token. Chat uses `/api/ws`; messages and the forum continue to use authenticated REST endpoints.

Tutor job openings remain pending until a Super Admin approves them. Super Admin openings are published immediately. Students can apply to published openings and track or withdraw their applications from the Career Opportunities and My Applications pages.

## LearnSphere Live classrooms and recordings

Built-in classrooms use LiveKit Cloud for real-time audio, video, screen sharing, and room-composite recording. Classroom metadata and recording state are stored in MySQL. Keep the recording bucket private; LearnSphere issues short-lived playback URLs only after checking the signed-in user's institute and class batch.

Configure these backend environment variables on the server:

- `LIVEKIT_URL` — the secure WebSocket URL for the LiveKit Cloud project (`wss://...`)
- `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` — LiveKit server credentials; never expose them to the browser
- `RECORDING_S3_BUCKET` and `RECORDING_S3_REGION` — private S3-compatible bucket and region
- `RECORDING_S3_ACCESS_KEY` and `RECORDING_S3_SECRET_KEY` — credentials used by LiveKit Egress to upload and by the backend to verify and sign playback
- `RECORDING_S3_ENDPOINT` — optional HTTPS endpoint for an S3-compatible provider; leave empty for AWS S3
- `RECORDING_S3_FORCE_PATH_STYLE` — set `true` when required by the S3-compatible provider
- `RECORDING_URL_TTL_SECONDS` — optional signed playback URL lifetime from 60 to 3600 seconds (default: 600)

Enable Egress for the LiveKit Cloud project. Grant the storage credentials access only to the recording bucket/prefix, with the read, write, and multipart-upload permissions needed for recording and playback. Configure the bucket for browser video playback from the frontend origin, and apply a bucket lifecycle rule if recordings should expire after a retention period. The application does not currently delete recordings automatically.

Instructors explicitly start and stop each recording. The classroom shows a recording notice, and the instructor must confirm that participants have been notified and consented before starting. Missing LiveKit or storage configuration is reported as an error; no media is recorded locally or publicly.
