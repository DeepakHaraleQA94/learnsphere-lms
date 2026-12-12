FROM node:22-bookworm-slim

ENV NODE_PATH=/usr/local/lib/node_modules
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
      build-essential \
      openjdk-17-jdk-headless \
      php-cli \
      python3 \
    && rm -rf /var/lib/apt/lists/* \
    && npm install --global typescript@5

COPY runner.js /opt/runner.js
RUN chmod 0444 /opt/runner.js

USER 65532:65532
WORKDIR /tmp
