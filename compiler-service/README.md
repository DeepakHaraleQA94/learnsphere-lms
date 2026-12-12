# IntelSkill CodeLab execution service

Student programs run in short-lived Docker containers, not in the Next.js or Spring Boot process. The host needs Node.js and Docker Engine; the runner image provides Java, Python, C, C++, JavaScript, TypeScript, and PHP runtimes.

Build the isolated runner image:

```powershell
docker build -t learnsphere-codelab-runner:local -f compiler-service\Dockerfile compiler-service
```

Start the compiler service from the project root:

```powershell
$env:CODELAB_RUNNER_IMAGE = 'learnsphere-codelab-runner:local'
node compiler-service\server.js
```

Configure the Next.js server with `CODELAB_SANDBOX_URL=http://127.0.0.1:9090` and restart it. CodeLab returns an explicit unavailable error when this dedicated service is not configured; it never falls back to executing student code in the application process.

The compiler service loads authoritative test cases from `problems.json`; client requests cannot supply or override expected outputs. `RUN` executes only the student's custom input and does not grade or create a submission. `SUBMIT` grades against the server-owned case bank, and hidden case inputs and outputs are never returned.

The runner uses no host mounts, disables container networking, drops Linux capabilities, runs as an unprivileged user, and applies CPU, memory, process, wall-clock, filesystem, and output limits. Use a rootless Docker daemon in production and keep Docker patched. Never expose the compiler service directly to the public internet; put it behind authenticated internal networking.

Run the service contract tests with:

```powershell
node --test compiler-service\server.test.js
```
