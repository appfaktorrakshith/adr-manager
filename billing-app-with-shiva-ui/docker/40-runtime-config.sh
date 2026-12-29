#!/bin/sh
set -e

WEBROOT="${WEBROOT:-/usr/share/nginx/html}"
CONFIG_FILE="${WEBROOT}/config.json"

API_BASE_URL="${VITE_API_BASE_URL:-}"

printf '{"apiBaseUrl":"%s"}\n' "${API_BASE_URL}" > "${CONFIG_FILE}"

echo "Runtime config written to ${CONFIG_FILE}: apiBaseUrl=${API_BASE_URL}"
