#!/usr/bin/env bash
#
# heic-to-jpg.sh — convert iPhone HEIC photos to JPEG for the blog CDN, and
# optionally upload them to S3.
#
# JPEGs go to a "jpg" folder next to each photo. The colour profile is kept;
# all other metadata (including GPS location) is removed. Photos that already
# have a JPEG there are not converted again, but -u still uploads them.
#
# Usage:
#   scripts/heic-to-jpg.sh [-u] <file-or-folder>...
#
# Options:
#   -u    Upload the JPEGs to S3 (never replaces a file already in the bucket)
#   -h    Show this help
#
# Needs ImageMagick with HEIC support (Fedora: ImageMagick-heic), and the AWS
# CLI for -u.
#
set -euo pipefail

# ---- Settings ---------------------------------------------------------------
BUCKET=""         # S3 bucket name, without s3://
FOLDER="food"     # folder inside the bucket; "" for the top level
MAX_SIZE=2400     # longest side in pixels; smaller photos are not enlarged
QUALITY=90        # JPEG quality, 1–100
# -----------------------------------------------------------------------------

die() { printf 'error: %s\n' "$*" >&2; exit 1; }

# Print the header comment block (from line 2 to the first non-comment line).
usage() { awk 'NR>1 { if (/^#/) { sub(/^# ?/, ""); print } else { exit } }' "$0"; }

UPLOAD=0
while getopts ':uh' opt; do
  case "$opt" in
    u) UPLOAD=1 ;;
    h) usage; exit 0 ;;
    *) die "unknown option -$OPTARG (see -h)" ;;
  esac
done
shift $((OPTIND - 1))
[ $# -ge 1 ] || { usage >&2; exit 1; }

command -v magick >/dev/null || die "ImageMagick (magick) not found"
if [ "$UPLOAD" -eq 1 ]; then
  [ -n "$BUCKET" ] || die "set BUCKET at the top of $0 before using -u"
  command -v aws >/dev/null || die "AWS CLI (aws) not found"
fi

files=()
for arg in "$@"; do
  if [ -d "$arg" ]; then
    mapfile -d '' found < <(find "$arg" -maxdepth 1 -type f \
      \( -iname '*.heic' -o -iname '*.heif' \) -print0 | sort -z)
    files+=("${found[@]}")
  elif [ -f "$arg" ]; then
    case "${arg,,}" in
      *.heic|*.heif) files+=("$arg") ;;
      *) die "not a HEIC file: $arg" ;;
    esac
  else
    die "not found: $arg"
  fi
done
[ "${#files[@]}" -gt 0 ] || die "no HEIC files found"

failed=0
for src in "${files[@]}"; do
  name="$(basename "$src")"
  out_dir="$(dirname "$src")/jpg"
  out="$out_dir/${name%.*}.jpg"

  if [ -e "$out" ]; then
    printf 'exists    %s\n' "$out"
  else
    mkdir -p "$out_dir"
    # Write to a temporary name so an interrupted run leaves no broken JPEG.
    if magick "${src}[0]" -auto-orient -resize "${MAX_SIZE}x${MAX_SIZE}>" \
         -quality "$QUALITY" +profile '!icc,*' "jpg:$out.part"; then
      mv "$out.part" "$out"
      printf 'converted %s (%s)\n' "$out" "$(du -h --apparent-size "$out" | cut -f1)"
    else
      rm -f "$out.part"
      printf 'FAILED    %s\n' "$src" >&2
      failed=$((failed + 1))
      continue
    fi
  fi

  if [ "$UPLOAD" -eq 1 ]; then
    key="${FOLDER:+${FOLDER%/}/}$(basename "$out")"
    # --if-none-match '*' makes S3 refuse to replace an existing file.
    if err="$(aws s3api put-object --bucket "$BUCKET" --key "$key" --body "$out" \
         --content-type image/jpeg --if-none-match '*' 2>&1 >/dev/null)"; then
      printf 'uploaded  s3://%s/%s\n' "$BUCKET" "$key"
    elif [[ "$err" == *PreconditionFailed* ]]; then
      printf 'skipped   s3://%s/%s (name already in bucket)\n' "$BUCKET" "$key"
    else
      printf 'UPLOAD FAILED %s: %s\n' "$out" "$err" >&2
      failed=$((failed + 1))
    fi
  fi
done

[ "$failed" -eq 0 ] || die "$failed file(s) had problems"
