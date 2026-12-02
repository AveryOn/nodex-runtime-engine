#!/usr/bin bash
set -e

node --env-file=.env src/generate-data.mts
