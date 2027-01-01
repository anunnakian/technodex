// Personalises the offer when arriving from a tool page (audit.html?tool=<slug>).
const auditSlug = new URLSearchParams(window.location.search).get("tool");
const emailLinks = document.querySelectorAll("[data-audit-email]");

async function personaliseOffer() {
  if (!auditSlug) return;
  try {
    const res = await fetch("./data/frameworks.json");
    const fw = (await res.json()).find((f) => f.slug === auditSlug);
    if (!fw) return;
    document.getElementById("auditTitle").textContent = `Still running ${fw.name}?`;
    const subject = encodeURIComponent(`Stack audit request: ${fw.name}`);
    emailLinks.forEach((link) => {
      link.href = `mailto:contact@thoth.fr?subject=${subject}`;
    });
  } catch (err) {
    // The generic page still works without the tool name.
    console.error("Failed to load framework data:", err);
  }
}

emailLinks.forEach((link) => {
  link.addEventListener("click", () => {
    gtag("event", "audit_email_click", { tool: auditSlug || "none" });
  });
});

personaliseOffer();
