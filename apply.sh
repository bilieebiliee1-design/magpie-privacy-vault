#!/bin/sh
# Apply the reviewed series to a clean worktree at the published source pin.
set -eu
usage() { printf '%s\n' 'usage: ./apply.sh [--check] /path/to/a/clean/magpie/checkout' >&2; exit 2; }
check=false
case "${1:-}" in --check) check=true; shift;; -h|--help) usage;; esac
[ "$#" -eq 1 ] || usage
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repo=$(CDPATH= cd -- "$1" && pwd)
pin=$(cat "$here/UPSTREAM_REVISION")
patch="$here/patches/magpie-privacy-vault.patch"
[ -f "$patch" ] || { echo "Patch series is missing." >&2; exit 1; }
head=$(git -C "$repo" rev-parse --verify HEAD)
[ "$head" = "$pin" ] || { printf 'Expected upstream revision %s; found %s.\n' "$pin" "$head" >&2; exit 1; }
[ -z "$(git -C "$repo" status --porcelain=v1)" ] || { echo "Use a clean checkout; no changes were applied." >&2; exit 1; }
if [ "$check" = true ]; then
    tmp=$(mktemp -d "${TMPDIR:-/tmp}/magpie-patch-check.XXXXXXXX")
    cleanup() { git -C "$repo" worktree remove --force "$tmp" 2>/dev/null || rmdir "$tmp" 2>/dev/null || true; }
    trap cleanup EXIT
    trap 'exit 130' INT
    trap 'exit 143' TERM
    git -C "$repo" worktree add --quiet --detach "$tmp" "$pin"
    git -C "$tmp" -c user.name='Magpie patch check' -c user.email='patch-check@example.invalid' am --quiet "$patch"
    printf 'Patch verified; checkout unchanged. Source tree: %s\n' "$(git -C "$tmp" rev-parse 'HEAD^{tree}')"
    exit
fi
if ! git -C "$repo" am "$patch"; then
    printf '%s\n' 'Patch did not apply. Review Git’s output and use git am --abort if the series is incomplete.' >&2
    exit 1
fi
printf 'Privacy Vault applied at %s. Follow the README to build and run it.\n' "$(git -C "$repo" rev-parse --short HEAD)"
