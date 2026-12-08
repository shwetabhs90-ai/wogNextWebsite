#!/bin/sh
# After an edit inside wognext-site/, run React Plumber's agent check (the command `plumber install --hooks`
# writes) and hand its report to the agent. Claude Code only shows a hook's output to the agent on exit 2.
f=$(jq -r '.tool_input.file_path // empty')
case "$f" in
  */wognext-site/node_modules/*|*/wognext-site/dist/*) exit 0 ;;
  */wognext-site/*) ;;
  *) exit 0 ;;
esac
cd "$CLAUDE_PROJECT_DIR/wognext-site" || exit 0
out=$(npx --no-install plumber check --changed --agent --strict-ledger 2>&1) && exit 0
printf 'React Plumber found design-system drift after this edit:\n%s\n' "$out" | head -c 12000 >&2
exit 2
