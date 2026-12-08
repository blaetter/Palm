/**
 * @file
 * Reading progress: the red bar below the fixed header (#scrollbar) shows how much of the article text has been read.
 *
 * Measured on the text itself (the body field of the article marked with data-reading-progress in
 * palm_preprocess_node()), not on the whole page: author box, teasers and footer below the text do not count. The bar
 * is at 0 % while the text starts below the window and at 100 % as soon as its end has come into the window, so short
 * texts reach the end as well. Content loaded later (images, teasers) moves or resizes the text; a ResizeObserver on
 * the page recalculates it without waiting for the next scroll event.
 *
 * The look (2 px, red, only in the fixed header) comes from .scroll-indicator in the legacy CSS (bundle/palm.css).
 */
(function (Drupal, once) {
  'use strict';

  Drupal.behaviors.palmReadingProgress = {
    attach: function (context) {
      once('palm-reading-progress', '[data-reading-progress]', context).forEach(function (article) {
        var bar = document.getElementById('scrollbar');
        var text = article.querySelector('.field--name-body') || article;
        if (!bar) {
          return;
        }
        bar.classList.add('scroll-indicator');

        var frame = 0;

        function update() {
          frame = 0;
          var rect = text.getBoundingClientRect();
          var share = rect.height > 0 ? (window.innerHeight - rect.top) / rect.height : 1;
          bar.style.width = (Math.min(1, Math.max(0, share)) * 100).toFixed(2) + '%';
        }

        function schedule() {
          if (!frame) {
            frame = window.requestAnimationFrame(update);
          }
        }

        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule, { passive: true });
        if ('ResizeObserver' in window) {
          new ResizeObserver(schedule).observe(document.documentElement);
        }
        update();
      });
    }
  };
})(Drupal, once);
