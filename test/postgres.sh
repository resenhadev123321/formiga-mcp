#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/pg-test
npm install --prefix "$PWD/build/pg-test" --no-fund --no-audit --save-exact embedded-postgres@19.0.0-beta.20
cp test/postgres.mjs build/pg-test/check.mjs
node build/pg-test/check.mjs
