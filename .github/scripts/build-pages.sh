#!/usr/bin/env bash
# Builds the GitHub Pages site from every branch:
#   <default branch>  ->  site root
#   any other branch  ->  preview/<branch-name>/   (slashes become dashes)
# Usage: build-pages.sh <output-dir> <default-branch>
set -euo pipefail
out="${1:-_site}"
default="${2:-main}"

rm -rf "$out"
mkdir -p "$out/preview"

export_branch() {
  local ref="$1" dest="$2"
  mkdir -p "$dest"
  git archive "$ref" | tar -x -C "$dest"
  # development-only files are not part of the site
  rm -rf "$dest/.github" "$dest/tests"
}

export_branch "origin/$default" "$out"

links=""
while read -r branch; do
  [ -z "$branch" ] && continue
  case "$branch" in HEAD | gh-pages | "$default") continue ;; esac
  slug=$(printf '%s' "$branch" | tr '/' '-' | tr -cd 'A-Za-z0-9._-')
  export_branch "origin/$branch" "$out/preview/$slug"
  date=$(git log -1 --format=%cd --date=format:'%d %b %Y %H:%M' "origin/$branch")
  subject=$(git log -1 --format=%s "origin/$branch" | sed 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g')
  links="$links<li><a href=\"$slug/\">$branch</a><br><small>$date · $subject</small></li>"
  echo "preview: $branch -> preview/$slug/"
done < <(git for-each-ref --format='%(refname:lstrip=3)' refs/remotes/origin)

cat > "$out/preview/index.html" <<HTML
<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Daily Brass: branch previews</title>
<style>body{font-family:system-ui,sans-serif;max-width:700px;margin:30px auto;padding:0 16px;background:#f6f4ef;color:#1d1d1f}
h1{color:#14213d}li{margin:0 0 14px}a{font-weight:700;color:#22335c}small{color:#666b75}</style></head>
<body><h1>Branch previews</h1>
<p>Each branch is published here for testing before it is merged. Progress in a preview is kept separate from the live app.</p>
<p><a href="../">← Live app (main)</a></p>
<ul>${links:-<li>No branches waiting to be merged.</li>}</ul>
</body></html>
HTML

touch "$out/.nojekyll"
