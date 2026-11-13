#!/bin/zsh
set -e
cd "${0:A:h}"
if [[ -d "release/mac-arm64/Just Direct it.app" ]]; then
  open "release/mac-arm64/Just Direct it.app"
else
  print "The packaged app is missing. Run npm ci, then npm start in this folder."
  read -r "?Press Return to close."
fi
