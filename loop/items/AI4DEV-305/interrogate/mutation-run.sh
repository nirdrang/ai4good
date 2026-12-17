#!/usr/bin/env bash
# usage: run.sh <AT filter> [logfile]
W=/home/user/ai4good
cd $W
AT_TIER=loop AT_REGISTRATION_DIR=$(mktemp -d) bun --no-env-file node_modules/vitest/vitest.mjs run --root $W/tests/at --config $W/tests/at/vitest.config.ts suites/req-010/h-project-page-screen.test.ts -t "$1" 2>&1
