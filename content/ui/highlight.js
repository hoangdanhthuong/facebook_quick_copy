let animation;
export function highlight(element) {
  animation?.cancel();
  animation = element.animate(
    [
      { outline: "2px solid #2875f0", backgroundColor: "#2875f02b" },
      { outline: "2px solid transparent", backgroundColor: "transparent" },
    ],
    {
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 1
        : 850,
    },
  );
}

export function clearHighlight() {
  animation?.cancel();
  animation = undefined;
}
