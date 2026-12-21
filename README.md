# LearnSphere LMS — Setup and Run Guide

This guide explains how to run the application on an Ubuntu server without Dockerizing the frontend or Spring Boot backend. Docker is required only for the isolated CodeLab runner.

## 1. Project components and ports

| Component | Technology | Port |
|---|---|---:|
| Frontend | Next.js 16 / React 19 | 3000 |
| Backend | Java 17 / Spring Boot | 8080 |
| MySQL | MySQL Server | 3306 |
| CodeLab service | Node.js | 9090 (localhost only) |
| CodeLab execution | Docker runner containers | Internal |

The backend uses the MySQL database \`intelskill_lms\`. Its startup configuration creates the LMS and communications tables. It does not create demo users, institutes, courses, or other sample records.

## 2. Install prerequisites on Ubuntu

Update packages:

\`\`\`bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y git curl ca-certificates build-essential unzip
\`\`\`

Install Java 17 and Maven:

\`\`\`bash
sudo apt install -y openjdk-17-jdk maven
java -version
mvn -version
\`\`\`

Install Node.js 22 (also suitable for the compiler runner image):

\`\`\`bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node --version
npm --version
\`\`\`

Install MySQL:

\`\`\`bash
sudo apt install -y mysql-server
sudo systemctl enable --now mysql
sudo systemctl status mysql
\`\`\`

Install Docker Engine using the official Ubuntu instructions:
https://docs.docker.com/engine/install/ubuntu/

After installation, verify Docker:

\`\`\`bash
sudo docker version
sudo systemctl enable --now docker
\`\`\`

**Docker access warning:** membership in the \`docker\` group grants root-equivalent privileges. Do not add users to that group casually. For production, prefer a properly configured rootless Docker daemon for the CodeLab service.

## 3. Clone the repository

\`\`\`bash
cd ~
git clone https://github.com/DeepakHaraleQA94/learnsphere-lms.git
cd learnsphere-lms
\`\`\`

If the repository is already cloned, update it instead:

\`\`\`bash
cd ~/learnsphere-lms
git pull origin master
\`\`\`

## 4. Create the MySQL database and application user

Open the MySQL shell:

\`\`\`bash
sudo mysql
\`\`\`

Run the following SQL. Replace the example password with a strong, unique password:

\`\`\`sql
CREATE DATABASE intelskill_lms
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'learnsphere_app'@'localhost'
  IDENTIFIED BY 'REPLACE_WITH_A_STRONG_PASSWORD';

GRANT ALL PRIVILEGES ON intelskill_lms.*
  TO 'learnsphere_app'@'localhost';

FLUSH PRIVILEGES;
EXIT;
\`\`\`

Check the connection:

\`\`\`bash
mysql -u learnsphere_app -p -D intelskill_lms
\`\`\`

Then run \`SELECT DATABASE();\` and \`EXIT;\`.

## 5. Configure and start the backend

Open a terminal in the repository:

\`\`\`bash
cd ~/learnsphere-lms/backend
\`\`\`

Set the required environment variables in this terminal. Use the same database password created above:

\`\`\`bash
export MYSQL_URL='jdbc:mysql://127.0.0.1:3306/intelskill_lms'
export MYSQL_USERNAME='learnsphere_app'
export MYSQL_PASSWORD='REPLACE_WITH_THE_DATABASE_PASSWORD'
export JWT_SECRET="$(openssl rand -base64 48)"
export WEBSOCKET_ALLOWED_ORIGINS='http://localhost:3000'
\`\`\`

Optional first-run Super Admin bootstrap. Set these only when the database is empty and you want the application to create the initial Super Admin:

\`\`\`bash
export BOOTSTRAP_ADMIN_EMAIL='admin@example.com'
export BOOTSTRAP_ADMIN_PASSWORD='REPLACE_WITH_A_STRONG_PASSWORD'
\`\`\`

Start the backend:

\`\`\`bash
mvn spring-boot:run
\`\`\`

The backend listens on port \`8080\` and uses the \`/api\` context path. Keep this terminal open while running in development. After the first successful bootstrap, remove the two \`BOOTSTRAP_ADMIN_*\` variables from your environment.

To build the backend artifact instead:

\`\`\`bash
mvn clean package
\`\`\`

## 6. Build and start the CodeLab runner

CodeLab execution is isolated in short-lived Docker containers. Build its runner image from the repository root:

\`\`\`bash
cd ~/learnsphere-lms
sudo docker build -t learnsphere-codelab-runner:local -f compiler-service/Dockerfile compiler-service
\`\`\`

The compiler service itself runs as a Node.js process and listens on localhost port \`9090\` by default:

\`\`\`bash
export CODELAB_RUNNER_IMAGE='learnsphere-codelab-runner:local'
node compiler-service/server.js
\`\`\`

In another terminal, check its health:

\`\`\`bash
curl http://127.0.0.1:9090/health
\`\`\`

A healthy response reports \`"status":"healthy"\`. If the service cannot access the Docker daemon or the runner image is missing, it reports unavailable.

Run its contract tests from the repository root:

\`\`\`bash
node --test compiler-service/server.test.js
\`\`\`

Do not expose port \`9090\` directly to the public internet. The service binds to \`127.0.0.1\` by default.

## 7. Configure and start the frontend

Open another terminal:

\`\`\`bash
cd ~/learnsphere-lms/frontend
\`\`\`

Create the local environment file:

\`\`\`bash
cat > .env.local <<'EOF'
NEXT_PUBLIC_API_URL=http://localhost:8080
CODELAB_SANDBOX_URL=http://127.0.0.1:9090
EOF
\`\`\`

Install dependencies and start Next.js:

\`\`\`bash
npm install
npm run dev
\`\`\`

Open the application at:

\`\`\`text
http://localhost:3000
\`\`\`

Sign in again after backend configuration so the browser receives a signed session token. The backend API context path is \`/api\`.

## 8. Start-up order

For local development, start the components in this order, each in its own terminal:

1. MySQL: \`sudo systemctl start mysql\`
2. Backend: \`cd ~/learnsphere-lms/backend && mvn spring-boot:run\` (with the backend environment variables from section 5 set in that terminal).
3. CodeLab: build the runner image once, then run \`node compiler-service/server.js\` with \`CODELAB_RUNNER_IMAGE\` set.
4. Frontend: \`cd ~/learnsphere-lms/frontend && npm run dev\`.

## 9. Basic verification

Check that MySQL is running:

\`\`\`bash
sudo systemctl is-active mysql
\`\`\`

Check that the frontend and backend ports are listening:

\`\`\`bash
sudo ss -lntp | grep -E ':3000|:8080|:9090'
\`\`\`

Check CodeLab health:

\`\`\`bash
curl -i http://127.0.0.1:9090/health
\`\`\`

Open \`http://localhost:3000\` in a browser and sign in. Review the backend and frontend terminal output if a service does not start.

## 10. Important configuration notes

- Never commit \`.env.local\`, database passwords, bootstrap credentials, JWT secrets, LiveKit secrets, or storage access keys.
- Configure \`LIVEKIT_URL\`, \`LIVEKIT_API_KEY\`, \`LIVEKIT_API_SECRET\`, and the \`RECORDING_S3_*\` variables on the backend only if using Live classrooms and recordings. Follow the backend README for the private bucket and LiveKit Egress requirements.
- The backend creates schema tables, not demo data. Create the initial Super Admin using the optional bootstrap variables on an empty database; then sign in and configure the remaining application data through the supported application flows.
- The compiler service requires Docker and its runner image. CodeLab will report unavailable if either is missing.
- These commands describe a development/manual server setup. Before exposing the application publicly, configure HTTPS, a reverse proxy, firewall rules, persistent service management (systemd), secure secrets storage, backups, and production-grade database and Docker isolation. Do not treat \`npm run dev\` or \`mvn spring-boot:run\` as production service commands.

## 11. Component-specific documentation

- Backend environment variables and LiveKit recording configuration: [backend/README.md](backend/README.md)
- CodeLab service details: [compiler-service/README.md](compiler-service/README.md)
- Frontend development notes: [frontend/README.md](frontend/README.md)
