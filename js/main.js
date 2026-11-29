/**
 * Alineplane landing page — main scripts
 * Mobile menu, form handling, and subtle animations
 */

(function() {
  'use strict';

  // Mobile menu toggle
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const menuClose = document.querySelector('.mobile-menu-close');
  const menuLinks = document.querySelectorAll('.mobile-menu-item');

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileMenu.getAttribute('aria-hidden') === 'false';
      mobileMenu.setAttribute('aria-hidden', !isOpen);
      menuToggle.setAttribute('aria-expanded', !isOpen);
      document.body.style.overflow = isOpen ? '' : 'hidden';
    });

    if (menuClose) {
      menuClose.addEventListener('click', () => {
        mobileMenu.setAttribute('aria-hidden', 'true');
        menuToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    }

    menuLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.setAttribute('aria-hidden', 'true');
        menuToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  // Form handling
  const reviewForm = document.getElementById('review-form');
  if (reviewForm) {
    reviewForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const formData = new FormData(reviewForm);
      const data = {};
      formData.forEach((value, key) => {
        data[key] = value;
      });

      console.log('Form submitted:', data);
      
      // Show success message
      reviewForm.innerHTML = `
        <div style="padding: 32px; text-align: center; background: var(--surface-2); border-radius: var(--radius-sm);">
          <p style="font-size: 1.125rem; margin-bottom: 8px;">Thanks — we'll reply with a time and, if you sent a repo, a first-pass plan.</p>
        </div>
      `;
    });
  }

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#' || href === '#top') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });

  // Animate diagram bars on scroll (if not prefers-reduced-motion)
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  if (!prefersReducedMotion) {
    const diagramBars = document.querySelectorAll('.diagram-bar');
    
    if (diagramBars.length > 0) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const bar = entry.target;
            const index = bar.getAttribute('data-index');
            const rect = bar.querySelector('rect');
            
            if (rect) {
              rect.style.transform = 'scaleX(0)';
              rect.style.transformOrigin = 'left center';
              rect.style.transition = `transform 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${index * 0.15}s`;
              
              setTimeout(() => {
                rect.style.transform = 'scaleX(1)';
              }, 50);
            }
            
            observer.unobserve(bar);
          }
        });
      }, { threshold: 0.5 });
      
      diagramBars.forEach(bar => observer.observe(bar));
    }
  }

  // Add scroll-based header shadow
  let lastScroll = 0;
  const header = document.querySelector('.header');
  
  window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    
    if (currentScroll > 10) {
      header.style.boxShadow = '0 1px 0 var(--line), 0 2px 8px rgba(0, 0, 0, 0.1)';
    } else {
      header.style.boxShadow = '';
    }
    
    lastScroll = currentScroll;
  }, { passive: true });

})();
