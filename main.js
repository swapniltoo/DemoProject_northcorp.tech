/**
 * main.js – NorthCorp Tech demo site interactions
 */

document.addEventListener('DOMContentLoaded', () => {
  initContactForm();
  initSmoothNav();
});

/**
 * Contact form – client-side validation and submission feedback.
 */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');

  if (!form || !status) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();

    if (!name || !email || !message) {
      showStatus(status, 'Please fill in all fields.', 'error');
      return;
    }

    if (!isValidEmail(email)) {
      showStatus(status, 'Please enter a valid email address.', 'error');
      return;
    }

    // Simulate form submission (replace with a real API call as needed)
    showStatus(status, 'Sending…', 'info');
    setTimeout(() => {
      showStatus(status, 'Thank you! We will be in touch soon.', 'success');
      form.reset();
    }, 1000);
  });
}

/**
 * Highlight the active navigation link based on the current scroll position.
 */
function initSmoothNav() {
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const navLinks = Array.from(document.querySelectorAll('nav a[href^="#"]'));

  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((link) => {
            link.classList.toggle(
              'active',
              link.getAttribute('href') === `#${entry.target.id}`
            );
          });
        }
      });
    },
    { rootMargin: '-40% 0px -55% 0px' }
  );

  sections.forEach((section) => observer.observe(section));
}

/* ── Helpers ── */

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function showStatus(element, message, type) {
  element.textContent = message;
  element.style.color =
    type === 'success' ? '#00c6a2' : type === 'error' ? '#dc3545' : '#6c757d';
}
