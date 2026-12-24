set shell := ["bash", "-cu"]

export PATH := justfile_directory() / "node_modules/.bin:" + env("PATH")

# 一覧を出す
default:
    @just --list

# 依存を入れる（bun.lock は書き換えない）
install:
    bun install --frozen-lockfile

# 画面のテストで使う Chromium を入れる
install-browser:
    playwright install --only-shell chromium

# お部屋を立ち上げる（データは data/ に残る）
start:
    NODE_ENV=production bun standalone/server/main.ts

# お部屋を立ち上げ、コードを直すたびに画面へ反映する
dev:
    bun --hot standalone/server/main.ts

# 整形する（ファイルを書き換える）
fmt:
    prettier --write . --log-level warn
    eslint --fix .

# 静的検査（書き換えない）: 整形、書き方、置き場所と呼ぶ向き、型、文書のリンク、秘密の漏れ、GitHub Actions
lint:
    prettier --check . --log-level warn
    eslint --max-warnings 0 .
    tsc
    tsc -p web
    tsc -p standalone/web
    remark . .claude .github --quiet --frail --no-stdout
    betterleaks fs . --config .betterleaks.toml --no-allow-signatures --validate=false --analyze=false --redact --no-banner
    actionlint
    zizmor --offline --quiet .

# テスト（引数で絞り込める: just test direction）
test *names:
    bun test {{ names }}

# 画面のテスト（引数で絞り込める: just e2e -g 天気）
e2e *args:
    playwright test {{ args }}

# 道具の版が mise.toml と同じかを確かめる
versions:
    #!/usr/bin/env bash
    set -euo pipefail
    while IFS=' =' read -r tool version; do
      [ -n "$tool" ] || continue
      version=${version//\"/}
      command=$tool
      if [ "$tool" = just ]; then command={{ just_executable() }}; fi
      actual=$("$command" --version 2>&1)
      if ! grep -oE '[0-9]+(\.[0-9]+)+' <<<"$actual" | grep -xF "$version" >/dev/null; then
        echo "$tool の版が mise.toml（$version）と違う: $(head -1 <<<"$actual")。mise install で入れる" >&2
        exit 1
      fi
    done < <(mise config get -f mise.toml tools)

# 完了の条件。これが通れば終わり
check: versions lint test e2e
