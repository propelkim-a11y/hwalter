#!/usr/bin/env bash
set -Eeuo pipefail

# 활터왔소 프로젝트 백업/복원 관리 스크립트
#
# 주요 명령:
#   backup       ZIP과 SHA256/JSON 매니페스트 생성
#   verify       ZIP 무결성 및 SHA256 검증
#   list         백업 목록과 Git 태그 출력
#   status       현재 Git/백업 상태 출력
#   tag          깨끗한 HEAD에 annotated Git 태그 생성
#   commit-tag   현재 변경사항을 커밋한 뒤 태그 생성(명시적으로 사용)
#   restore      ZIP을 안전하게 복원(기존 디렉터리는 자동 보관)
#
# 예:
#   ./scripts/project-backup.sh backup --version 1.0.25
#   ./scripts/project-backup.sh verify /home/ubuntu/hwalter-isseo-v1.0.25-gps-ballistic-wind.zip
#   ./scripts/project-backup.sh tag --version 1.0.25-gps-ballistic-wind
#   ./scripts/project-backup.sh restore /home/ubuntu/hwalter-isseo-v1.0.25-gps-ballistic-wind.zip --target /home/ubuntu/hwalter-isseo-restored

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd -P)"
PROJECT_NAME="$(basename "$PROJECT_DIR")"
BACKUP_DIR="${BACKUP_DIR:-$(dirname "$PROJECT_DIR")}"
DEFAULT_VERSION="$(tr -d '\r\n' < "$PROJECT_DIR/VERSION.txt" 2>/dev/null | sed -E 's/.*([0-9]+\.[0-9]+\.[0-9]+).*/\1/' || true)"
DEFAULT_VERSION="${DEFAULT_VERSION:-0.0.0}"

log() { printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*"; }
die() { printf '오류: %s\n' "$*" >&2; exit 1; }
need_cmd() { command -v "$1" >/dev/null 2>&1 || die "필수 명령을 찾을 수 없습니다: $1"; }
require_project() { [[ -d "$PROJECT_DIR/.git" ]] || die "Git 프로젝트가 아닙니다: $PROJECT_DIR"; }

usage() {
  sed -n '1,28p' "$0"
  cat <<'EOF'

옵션:
  --version VERSION     백업 버전 또는 태그 이름에 사용할 버전
  --output FILE         백업 ZIP 경로
  --target DIR          복원 대상 디렉터리
  --force               복원 대상이 존재할 때 기존 디렉터리를 자동 보관
  --message TEXT        커밋/태그 설명
  --allow-dirty         변경사항이 있는 상태에서도 tag 명령 허용(권장하지 않음)
  --keep-staging        commit-tag에서 stage된 변경을 유지
  -h, --help            도움말
EOF
}

require_tools_for_backup() { need_cmd git; need_cmd zip; need_cmd unzip; need_cmd sha256sum; need_cmd find; }

current_commit() { git -C "$PROJECT_DIR" rev-parse HEAD 2>/dev/null || printf 'uncommitted'; }
git_dirty() { [[ -n "$(git -C "$PROJECT_DIR" status --porcelain)" ]]; }

exclude_args=(
  -x "$PROJECT_NAME/node_modules/*"
  -x "$PROJECT_NAME/dist/*"
  -x "$PROJECT_NAME/.git/*"
  -x "$PROJECT_NAME/coverage/*"
  -x "$PROJECT_NAME/.manus-logs/*"
  -x "$PROJECT_NAME/*.log"
  -x "$PROJECT_NAME/.env"
  -x "$PROJECT_NAME/.env.*"
  -x "$PROJECT_NAME/.DS_Store"
)

backup() {
  require_project; require_tools_for_backup
  local version="$DEFAULT_VERSION" output="" timestamp archive manifest checksum git_state dirty patch_file
  while (($#)); do
    case "$1" in
      --version) version="${2:?--version 값이 필요합니다}"; shift 2;;
      --output) output="${2:?--output 값이 필요합니다}"; shift 2;;
      -h|--help) usage; exit 0;;
      *) die "backup에서 알 수 없는 옵션: $1";;
    esac
  done
  [[ "$version" =~ ^[A-Za-z0-9._-]+$ ]] || die "버전에는 영문/숫자/._-만 사용할 수 있습니다."
  timestamp="$(date '+%Y%m%d-%H%M%S')"
  archive="${output:-$BACKUP_DIR/${PROJECT_NAME}-v${version}.zip}"
  archive="$(realpath -m "$archive")"
  manifest="${archive%.zip}.manifest.json"
  checksum="${archive}.sha256"
  patch_file="${archive%.zip}.working-tree.patch"
  mkdir -p "$(dirname "$archive")"
  [[ ! -e "$archive" ]] || die "이미 존재하는 백업입니다. 다른 --output을 지정하세요: $archive"

  git_state="$(git -C "$PROJECT_DIR" status --porcelain=v1)"
  dirty="false"; [[ -n "$git_state" ]] && dirty="true"
  git -C "$PROJECT_DIR" diff --binary > "$patch_file" || true
  (cd "$(dirname "$PROJECT_DIR")" && zip -qr "$archive" "$PROJECT_NAME" "${exclude_args[@]}")
  sha256sum "$archive" > "$checksum"
  cat > "$manifest" <<EOF
{
  "project": "$PROJECT_NAME",
  "version": "$version",
  "createdAt": "$(date -u '+%Y-%m-%dT%H:%M:%SZ')",
  "sourceDirectory": "$PROJECT_DIR",
  "gitCommit": "$(current_commit)",
  "gitBranch": "$(git -C "$PROJECT_DIR" branch --show-current 2>/dev/null || true)",
  "workingTreeDirty": $dirty,
  "archive": "$(basename "$archive")",
  "sha256File": "$(basename "$checksum")",
  "workingTreePatch": "$(basename "$patch_file")",
  "restoreCommand": "$(basename "$0") restore $(basename "$archive") --target <복원경로>"
}
EOF
  log "ZIP 백업 생성: $archive"
  log "SHA256 생성: $checksum"
  log "매니페스트 생성: $manifest"
  if [[ "$dirty" == true ]]; then log "주의: 커밋되지 않은 변경사항이 있어 patch도 함께 저장했습니다: $patch_file"; fi
}

verify() {
  require_tools_for_backup
  local archive="${1:-}" checksum
  [[ -n "$archive" ]] || die "verify에는 ZIP 경로가 필요합니다."
  archive="$(realpath -e "$archive")" || die "ZIP 파일이 없습니다: $archive"
  [[ "$archive" == *.zip ]] || die "ZIP 파일만 검증할 수 있습니다."
  checksum="${archive}.sha256"
  unzip -tq "$archive" >/dev/null || die "ZIP 내부 무결성 검사 실패: $archive"
  if [[ -f "$checksum" ]]; then
    (cd "$(dirname "$archive")" && sha256sum -c "$(basename "$checksum")") || die "SHA256 검증 실패"
  else
    log "SHA256 파일이 없어 ZIP 내부 검사만 완료했습니다: $checksum"
  fi
  log "백업 검증 성공: $archive"
}

list_backups() {
  require_tools_for_backup
  printf '\n== ZIP 백업 ==\n'
  find "$BACKUP_DIR" -maxdepth 1 -type f -name "${PROJECT_NAME}-v*.zip" -printf '%TY-%Tm-%Td %TH:%TM  %s bytes  %f\n' 2>/dev/null | sort -r || true
  printf '\n== Git 태그 ==\n'
  git -C "$PROJECT_DIR" tag --list --sort=-creatordate 'v*' | head -50 || true
}

status_cmd() {
  require_project
  printf '프로젝트: %s\n' "$PROJECT_DIR"
  printf '현재 브랜치: '; git -C "$PROJECT_DIR" branch --show-current
  printf '현재 커밋: '; current_commit
  if git_dirty; then printf '작업 트리: 변경사항 있음\n'; else printf '작업 트리: 깨끗함\n'; fi
  list_backups
}

tag_cmd() {
  require_project; need_cmd git
  local version="$DEFAULT_VERSION" message="" allow_dirty=false
  while (($#)); do
    case "$1" in
      --version) version="${2:?--version 값이 필요합니다}"; shift 2;;
      --message) message="${2:?--message 값이 필요합니다}"; shift 2;;
      --allow-dirty) allow_dirty=true; shift;;
      -h|--help) usage; exit 0;;
      *) die "tag에서 알 수 없는 옵션: $1";;
    esac
  done
  [[ "$version" == v* ]] || version="v$version"
  [[ "$allow_dirty" == true || ! git_dirty ]] || die "작업 트리가 변경되어 있습니다. 먼저 커밋하거나 --allow-dirty를 사용하세요."
  git -C "$PROJECT_DIR" rev-parse "$version" >/dev/null 2>&1 && die "이미 존재하는 Git 이름입니다: $version"
  message="${message:-활터왔소 $version 백업 기준점}"
  git -C "$PROJECT_DIR" tag -a "$version" -m "$message" HEAD
  log "annotated Git 태그 생성: $version -> $(current_commit)"
  [[ "$allow_dirty" == true ]] && log "주의: 태그는 현재 HEAD만 가리키며 미커밋 변경사항은 포함하지 않습니다. ZIP/patch도 함께 보관하세요."
}

commit_tag_cmd() {
  require_project; need_cmd git
  local version="$DEFAULT_VERSION" message="" keep_staging=false
  while (($#)); do
    case "$1" in
      --version) version="${2:?--version 값이 필요합니다}"; shift 2;;
      --message) message="${2:?--message 값이 필요합니다}"; shift 2;;
      --keep-staging) keep_staging=true; shift;;
      -h|--help) usage; exit 0;;
      *) die "commit-tag에서 알 수 없는 옵션: $1";;
    esac
  done
  [[ "$version" == v* ]] || version="v$version"
  git -C "$PROJECT_DIR" add -A
  if git -C "$PROJECT_DIR" diff --cached --quiet; then
    log "스테이징할 변경사항이 없어 기존 HEAD에 태그만 생성합니다."
  else
    message="${message:-feat: 활터왔소 $version 안전 복원 기준점}"
    git -C "$PROJECT_DIR" -c trailer.co-authored-by="Manus <dev-agent@manus.ai>" commit -m "$message" -m "Co-authored-by: Manus <dev-agent@manus.ai>"
  fi
  tag_cmd --version "$version" --message "${message:-활터왔소 $version 백업 기준점}"
  [[ "$keep_staging" == true ]] || git -C "$PROJECT_DIR" reset >/dev/null
}

restore() {
  require_tools_for_backup
  local archive="" target="" force=false temp root backup_old
  while (($#)); do
    case "$1" in
      --target) target="${2:?--target 값이 필요합니다}"; shift 2;;
      --force) force=true; shift;;
      -h|--help) usage; exit 0;;
      -*) die "restore에서 알 수 없는 옵션: $1";;
      *) [[ -z "$archive" ]] || die "복원 ZIP을 하나만 지정할 수 있습니다."; archive="$1"; shift;;
    esac
  done
  [[ -n "$archive" ]] || die "restore에는 ZIP 경로가 필요합니다."
  archive="$(realpath -e "$archive")" || die "ZIP 파일이 없습니다."
  verify "$archive"
  target="$(realpath -m "${target:-$PWD/${PROJECT_NAME}-restored}")"
  [[ "$target" != "/" && "$target" != "$HOME" ]] || die "위험한 복원 대상입니다: $target"
  if [[ -e "$target" ]]; then
    [[ "$force" == true ]] || die "복원 대상이 이미 존재합니다: $target (덮어쓰려면 --force)"
    backup_old="${target}.before-restore-$(date '+%Y%m%d-%H%M%S')"
    mv "$target" "$backup_old"
    log "기존 복원 대상 보관: $backup_old"
  fi
  temp="$(mktemp -d)"
  trap 'rm -rf "$temp"' RETURN
  unzip -q "$archive" -d "$temp"
  root="$temp/$PROJECT_NAME"
  [[ -d "$root" ]] || die "ZIP 구조가 예상과 다릅니다. 내부에 $PROJECT_NAME 디렉터리가 없습니다."
  mv "$root" "$target"
  log "복원 완료: $target"
  log "복원 후 권장 명령: cd '$target' && pnpm install && pnpm check && pnpm test && pnpm build"
}

main() {
  local command="${1:-}"; shift || true
  case "$command" in
    backup) backup "$@";;
    verify) verify "$@";;
    list) list_backups;;
    status) status_cmd;;
    tag) tag_cmd "$@";;
    commit-tag) commit_tag_cmd "$@";;
    restore) restore "$@";;
    -h|--help|help) usage;;
    *) usage; die "명령을 지정하세요: backup, verify, list, status, tag, commit-tag, restore";;
  esac
}

main "$@"
