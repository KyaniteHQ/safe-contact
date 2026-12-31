// The plates on the demo page: shows what their link holds right now, read from
// the page, not scripted. safe-contact makes the changes; this only reports them.
const plates = document.querySelector(".plates");
const code = document.querySelector(".live-code code");
const state = document.querySelector(".live span");
const again = document.querySelector(".live button");
const hidden = plates.querySelector("a").cloneNode(true); // as safe-contact drew it, before anyone reached for it

const report = () => {
  const link = plates.querySelector("a");
  const lower = plates.querySelector("text");
  const href = link.getAttribute("href");
  // Only when it differs: the observer below also sees this write.
  if (lower.textContent !== href) lower.textContent = href;
  code.textContent = link.outerHTML;
  again.hidden = link.hasAttribute("data-safe-contact");
  state.textContent = again.hidden
    ? "The script drew the real address on screen. The page code still holds the decoy."
    : "The address is now a normal mailto: link.";
};
again.addEventListener("click", () => plates.querySelector("a").replaceWith(hidden.cloneNode(true)));
new MutationObserver(report).observe(plates, { subtree: true, childList: true, attributes: true, attributeFilter: ["href"] });
report();
