#!/bin/bash
set -eu
exec /opt/homebrew/bin/python3 "$(dirname "$0")/preview-release.py" preview "$@"
