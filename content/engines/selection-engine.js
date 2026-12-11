export function selectText({ first, last, omitted }) {
  if (!first?.isConnected || !last?.isConnected) return false;
  const range = document.createRange();
  const start = first.data.length - first.data.trimStart().length;
  range.setStart(first, start);
  range.setEnd(last, last.data.trimEnd().length);
  if (
    omitted.some(
      (element) =>
        range.intersectsNode(element) &&
        element.getClientRects().length &&
        element.textContent.trim(),
    )
  )
    return false;
  const selection = getSelection();
  if (!selection) return false;
  selection.removeAllRanges();
  selection.addRange(range);
  return !selection.isCollapsed && Boolean(selection.toString().trim());
}
