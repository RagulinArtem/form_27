#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
test "$(git branch --show-current)" = main && test -z "$(git status --porcelain)" || {
 echo 'Нужна чистая ветка main. Сохрани изменения отдельно, затем повтори.' >&2; exit 1;
}
git fetch origin main
git merge --ff-only origin/main
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" || { echo 'Локальная ветка содержит дополнительные коммиты.' >&2; exit 1; }
