/**
 * @file
 * Reading progress: the red bar below the fixed header (#scrollbar) shows how much of the article text has been read.
 *
 * Measured on the text itself (the body field of the article marked with data-reading-progress in
 * palm_preprocess_node()), not on the whole page: footnotes, author box, teasers and footer below the text do not
 * count. The bar starts at 0 % when the text comes into the window, or at the top of the page if the text is already
 * in view there: the bar only shows with the fixed header, it would jump to the share in view otherwise. It is at
 * 100 % as soon as the end of the text has come into the window, so short texts reach the end as well. Content loaded
 * later (images, teasers) moves or resizes the text; a ResizeObserver on the page recalculates it without waiting for
 * the next scroll event.
 *
 * The look (2 px, red, only in the fixed header) comes from .scroll-indicator in the legacy CSS (bundle/palm.css).
 */
(function (Drupal, once) {
  'use strict';

  /**
   * The first footnote below the text (markup of Word or LibreOffice), null without footnotes. Old texts have no div
   * around it.
   */
  function firstFootnote(text) {
    var anchor = text.querySelector('a[name="_ftn1"], a[name="sdfootnote1sym"]');
    return text.querySelector('#ftn1, #sdfootnote1') || (anchor && anchor.closest('p'));
  }

  Drupal.behaviors.palmReadingProgress = {
    attach: function (context) {
      once('palm-reading-progress', '[data-reading-progress]', context).forEach(function (article) {
        var bar = document.getElementById('scrollbar');
        var text = article.querySelector('.field--name-body') || article;
        if (!bar) {
          return;
        }
        var footnote = firstFootnote(text);
        bar.classList.add('scroll-indicator');

        var frame = 0;

        function update() {
          frame = 0;
          var rect = text.getBoundingClientRect();
          var bottom = footnote ? footnote.getBoundingClientRect().top : rect.bottom;
          // Scroll positions where the text comes into the window and where its end does.
          var start = Math.max(0, rect.top + window.scrollY - window.innerHeight);
          var end = bottom + window.scrollY - window.innerHeight;
          var share = end > start ? (window.scrollY - start) / (end - start) : 1;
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
