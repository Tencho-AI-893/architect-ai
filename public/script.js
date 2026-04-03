// ===== CTA Click Tracking =====
document.addEventListener("DOMContentLoaded", function () {
  // Track CTA button clicks
  var ctaButtons = document.querySelectorAll(".cta-button");

  ctaButtons.forEach(function (button) {
    button.addEventListener("click", function (e) {
      var ctaLocation = this.getAttribute("data-cta") || "unknown";

      // Console log
      console.log("CTA_Clicked");

      // GA4 custom event (dummy)
      if (typeof gtag === "function") {
        gtag("event", "cta_click", {
          event_category: "engagement",
          event_label: "line_consultation",
          cta_location: ctaLocation,
        });
      }
    });
  });

  // ===== Scroll Reveal =====
  var revealElements = document.querySelectorAll(
    ".merit-card, .message-content, .section-title"
  );

  revealElements.forEach(function (el) {
    el.classList.add("reveal");
  });

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15,
      rootMargin: "0px 0px -40px 0px",
    }
  );

  revealElements.forEach(function (el) {
    observer.observe(el);
  });
});
