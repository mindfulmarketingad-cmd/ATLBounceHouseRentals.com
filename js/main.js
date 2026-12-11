/* Atlanta Bounce House Rental Directory - shared site scripts */
(function () {
  "use strict";

  // Mobile nav toggle
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      nav.classList.toggle("open");
      var expanded = nav.classList.contains("open");
      toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
    });
  }

  // Set current year in footers
  var years = document.querySelectorAll("[data-year]");
  var y = new Date().getFullYear();
  years.forEach(function (el) { el.textContent = y; });

  // Where quote requests are emailed (FormSubmit, free, no account).
  var LEAD_EMAIL = "mindfulmarketingad@gmail.com";

  function track(name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  }

  // Count taps on any call link as a lead event in Analytics
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a) track("phone_call_click", { link_url: a.getAttribute("href"), page_path: location.pathname });
  });

  // Quote form handling (homepage, service pages, bounce house pages, contact page)
  var forms = document.querySelectorAll("form[data-quote-form]");
  forms.forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var val = function (n) { return form[n] && form[n].value ? form[n].value.trim() : ""; };
      var data = {
        id: "L-" + Date.now(),
        name: val("name"),
        phone: val("phone"),
        email: val("email"),
        service: val("service"),
        date: val("event_date"),
        zip: val("zip"),
        message: val("message"),
        source: "Website Quote Form",
        page: location.href,
        created: new Date().toISOString()
      };
      if (!data.name || (!data.phone && !data.email)) {
        alertField(form);
        return;
      }
      try {
        var key = "abhr_leads";
        var existing = JSON.parse(localStorage.getItem(key) || "[]");
        existing.unshift(data);
        localStorage.setItem(key, JSON.stringify(existing));
      } catch (err) { /* storage unavailable */ }

      if (LEAD_EMAIL) {
        var payload = {
          _subject: "New quote request: " + (data.service || "Contact form") + (data.date ? " on " + data.date : "") + (data.zip ? " (" + data.zip + ")" : ""),
          _template: "table",
          _captcha: "false",
          _honey: form._honey ? form._honey.value : "",
          Name: data.name,
          Phone: data.phone,
          Email: data.email,
          Service: data.service,
          "Event date": data.date,
          "ZIP code": data.zip,
          Details: data.message,
          Page: data.page
        };
        if (data.email) payload._replyto = data.email;
        try {
          fetch("https://formsubmit.co/ajax/" + LEAD_EMAIL, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify(payload)
          }).then(function (r) { return r.text(); }).then(function (t) {
            if (/lead_debug/.test(location.search)) {
              var box = form.querySelector("[data-success]");
              if (box) { var pre = document.createElement("pre"); pre.setAttribute("data-debug", ""); pre.style.whiteSpace = "pre-wrap"; pre.textContent = "FormSubmit: " + t; box.appendChild(pre); }
            }
          }).catch(function (err) {
            if (/lead_debug/.test(location.search)) {
              var box = form.querySelector("[data-success]");
              if (box) { var pre = document.createElement("pre"); pre.textContent = "FormSubmit error: " + err; box.appendChild(pre); }
            }
          });
        } catch (err) { /* network unavailable */ }
      }
      track("generate_lead", { form: data.service ? "quote" : "contact", service: data.service, page_path: location.pathname });

      var success = form.querySelector("[data-success]");
      var fields = form.querySelector("[data-fields]");
      if (success) success.style.display = "block";
      if (fields) fields.style.display = "none";
      form.reset();
    });
  });

  function alertField(form) {
    var first = form.querySelector('[name="name"]');
    if (first && !first.value) { first.focus(); first.setAttribute("aria-invalid", "true"); return; }
    var ph = form.querySelector('[name="phone"]') || form.querySelector('[name="email"]');
    if (ph) { ph.focus(); ph.setAttribute("aria-invalid", "true"); }
  }
})();
