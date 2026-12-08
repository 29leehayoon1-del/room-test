#!/bin/bash
set -e
cd "$(dirname "$0")"
echo "Belde Defense: http://localhost:8000"
echo "Press Control+C to stop."
python3 -m http.server 8000
