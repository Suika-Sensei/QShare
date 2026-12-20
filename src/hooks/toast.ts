/** A small "done" pill that appears above the navigation and leaves by itself */
export function toast(message: string) {
  document.querySelector(".toast")?.remove();

  const element = document.createElement("div");
  element.className = "toast";
  element.setAttribute("role", "status");
  element.textContent = `✓ ${message}`;
  element.addEventListener("animationend", () => element.remove());
  document.body.appendChild(element);
}
