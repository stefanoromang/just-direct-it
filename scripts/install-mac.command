#!/bin/zsh
set -e
source_app="${1:-${0:A:h}/Just Direct it.app}"
if [[ ! -d "$source_app" ]]; then
  print "Extract the Mac ZIP, then place this script beside Just Direct it.app or pass its path as an argument."
  exit 1
fi
mkdir -p "$HOME/Applications"
target="$HOME/Applications/Just Direct it.app"
if [[ -e "$target" ]]; then
  print "An installation already exists. Use its automatic updater; nothing was overwritten."
  exit 1
fi
/usr/bin/ditto "$source_app" "$target"
open "$target"
