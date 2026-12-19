/**
 * @file
 * Footnotes in the text: the page opens below the line of the number and shows the footnote underneath.
 *
 * The gap is a float right after the number. It is too wide for the line of the number, so it starts below it and
 * pushes the following lines down; line breaks and hyphens stay. While its height is animated, the footnote in it
 * stands still and the lower edge uncovers it. Near the bottom of the window the page scrolls in the same movement
 * until the footnote is in view, above the fixed banners. A click into the text, Escape or the number closes it.
 * Scrolling does not: the footnote covers nothing, and closing it would move the text the reader is in.
 *
 * Progressive enhancement: the links and the footnotes below the text stay (markup of Word and LibreOffice, see
 * css/footnotes.css). Without JavaScript, with a modifier key or without a matching footnote the link jumps there.
 */
(function (Drupal, once) {
  'use strict';

  // Duration of the movement in milliseconds. Closing is faster, the reader wants to go on.
  var OPEN = 340;
  var CLOSE = 240;
  // Space below the footnote when the page scrolls to show it: about one line of the text.
  var EDGE = 36;
  // Fixed at the bottom of the window: promo banner (its bar, the block itself has no height, and its image, which
  // reaches above the bar) and cookie banner.
  var BOTTOM_BARS = '.promo--background-wrapper, .promo-image img, #sliding-popup';
  var REFERENCES = 'a[href*="#_ftn"]:not([href*="#_ftnref"]), a[href*="#sdfootnote"][href$="sym"]';
  // Elements around a number, in some old texts a div.
  var BLOCKS = 'p, li, h2, h3, h4, h5, h6, td, div';

  // All gaps on the page, an open one and those still closing:
  // {ref, text, block, last, element, content, height, from, to, start, duration}.
  var gaps = [];
  // The open one of them.
  var open = null;
  // While a footnote opens: the number, its position in the window and how far it moves up.
  var hold = null;
  var frame = 0;

  /**
   * The start of the footnote a number links to, null if the text has none.
   */
  function anchorOf(ref, text) {
    var name = decodeURIComponent(ref.hash.slice(1));
    var anchor = name ? text.querySelector('a[name="' + CSS.escape(name) + '"]') : null;
    return anchor && blockOf(anchor) !== text ? anchor : null;
  }

  /**
   * The paragraph a footnote starts with, in some old texts a div.
   */
  function blockOf(anchor) {
    return anchor.closest('p, li, td, div');
  }

  /**
   * The paragraphs of a footnote without its number, as spans: the note stands inside of a paragraph.
   */
  function contentOf(anchor) {
    var first = blockOf(anchor);
    var paragraphs = [first];
    // Further paragraphs only with a div around the footnote; in old texts anything may follow.
    if (first.parentElement.matches('div[id^="ftn"], div[id^="sdfootnote"]')) {
      for (var next = first.nextElementSibling; next && next.matches('p'); next = next.nextElementSibling) {
        paragraphs.push(next);
      }
    }
    return paragraphs.map(function (paragraph, index) {
      var copy = paragraph.cloneNode(true);
      if (index === 0) {
        var number = copy.querySelector('a[name="' + CSS.escape(anchor.name) + '"]');
        var wrapper = number.closest('sup');
        number.remove();
        if (wrapper && !wrapper.textContent.trim()) {
          wrapper.remove();
        }
      }
      copy.querySelectorAll('[id], [name]').forEach(function (element) {
        element.removeAttribute('id');
        element.removeAttribute('name');
      });
      var span = document.createElement('span');
      span.className = 'palm-footnote__paragraph';
      span.append.apply(span, copy.childNodes);
      trimStart(span);
      return span;
    });
  }

  /**
   * Removes the space between the number and the text, often non-breaking and in a superscript of its own.
   */
  function trimStart(element) {
    while (element.firstChild && !element.firstChild.textContent.trim()) {
      element.firstChild.remove();
    }
    var walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    if (walker.nextNode()) {
      walker.currentNode.data = walker.currentNode.data.trimStart();
    }
  }

  /**
   * Space taken by floats (box of the issue, images, initial) beside the lines from the given position on.
   */
  function floatsAt(text, block, top) {
    var space = { left: -Infinity, right: Infinity };
    var middle = text.getBoundingClientRect();
    middle = (middle.left + middle.right) / 2;

    text.querySelectorAll('*').forEach(function (element) {
      if (element.closest('.palm-footnote')) {
        return;
      }
      var style = getComputedStyle(element);
      if (style.float === 'none') {
        return;
      }
      var rect = element.getBoundingClientRect();
      if (!rect.width || rect.top - parseFloat(style.marginTop) > top || rect.bottom + parseFloat(style.marginBottom) <= top + 1) {
        return;
      }
      if (style.float === 'left' && rect.left < middle) {
        space.left = Math.max(space.left, rect.right + parseFloat(style.marginRight));
      }
      else if (style.float === 'right' && rect.right > middle) {
        space.right = Math.min(space.right, rect.left - parseFloat(style.marginLeft));
      }
    });

    // The initial is a pseudo element: measure its letter.
    var letter = getComputedStyle(block, '::first-letter');
    var node = document.createTreeWalker(block, NodeFilter.SHOW_TEXT).nextNode();
    if (block.matches('.initiale') && letter.float === 'left' && node) {
      var range = document.createRange();
      range.setStart(node, 0);
      range.setEnd(node, Math.min(node.length, node.data.search(/\S/) + 1));
      var rect = range.getBoundingClientRect();
      // Its box is as high as its line, lower than the letter with its ascent and descent.
      if ((rect.top + rect.bottom + parseFloat(letter.lineHeight)) / 2 > top + 1) {
        space.left = Math.max(space.left, rect.right + parseFloat(letter.marginRight));
      }
    }
    return space;
  }

  /**
   * Sets the width of a gap: the text and a bit of the margin, on phones up to the edges of the window.
   */
  function fit(gap) {
    var style = gap.element.style;
    var text = gap.text.getBoundingClientRect();
    var number = gap.ref.getBoundingClientRect();
    var block = gap.block.getBoundingClientRect();
    var blockStyle = getComputedStyle(gap.block);
    var from = block.left + parseFloat(blockStyle.paddingLeft) + parseFloat(blockStyle.borderLeftWidth);
    var to = block.right - parseFloat(blockStyle.paddingRight) - parseFloat(blockStyle.borderRightWidth);
    var phone = window.matchMedia('(max-width: 45rem)').matches;
    var width = document.documentElement.clientWidth;
    var bleed = phone ? text.left : Math.min(16, text.left);
    var floats = floatsAt(gap.text, gap.block, number.bottom + 6);
    var left = floats.left > text.left ? floats.left : text.left - bleed;
    var right = floats.right < text.right ? floats.right : Math.min(width, text.right + bleed);

    // The margins take back what reaches out of the paragraph, otherwise the float would not fit beside another one.
    style.width = (right - left) + 'px';
    style.marginLeft = Math.min(0, left - from) + 'px';
    style.marginRight = Math.min(0, to - right) + 'px';
    gap.content.style.paddingLeft = Math.max(0, text.left - left) + 'px';
    gap.content.style.paddingRight = Math.max(0, right - text.right) + 'px';
    gap.element.classList.toggle('palm-footnote--beside', floats.left > text.left);
  }

  /**
   * Whether the number is in the last line of its paragraph, so the gap starts at the end of it.
   *
   * A float does not stretch its paragraph. The padding of the paragraph does it then, otherwise the gap would use up
   * the space between the paragraphs.
   */
  function isLast(gap) {
    return gap.element.getBoundingClientRect().top > gap.block.getBoundingClientRect().bottom - 4;
  }

  function easeOut(time) {
    return 1 - Math.pow(1 - time, 3);
  }

  function easeInOut(time) {
    return time < 0.5 ? 2 * time * time : 1 - Math.pow(2 - 2 * time, 2) / 2;
  }

  function progress(now, start, duration) {
    return duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
  }

  function scrollBy(distance) {
    if (distance) {
      window.scrollTo({ top: window.scrollY + distance, behavior: 'instant' });
    }
  }

  /**
   * One frame of the movement: heights of all gaps, then the scroll position.
   */
  function move(now) {
    var busy = false;
    var above = 0;

    gaps.slice().forEach(function (gap) {
      if (gap.height === gap.to && gap.to) {
        return;
      }
      var time = progress(now, gap.start, gap.duration);
      var height = time === 1 ? gap.to : gap.from + (gap.to - gap.from) * (gap.to ? easeOut(time) : easeInOut(time));
      // A gap above the window must not move the text in it.
      if (gap.element.getBoundingClientRect().bottom < 0) {
        above += height - gap.height;
      }
      gap.height = height;
      gap.element.style.height = height + 'px';
      if (gap.last) {
        gap.block.style.paddingBottom = height + 'px';
      }
      if (time < 1) {
        busy = true;
      }
      else if (!gap.to) {
        remove(gap);
      }
    });

    if (hold) {
      var time = progress(now, hold.start, hold.duration);
      scrollBy(hold.ref.getBoundingClientRect().top - (hold.top - hold.distance * easeOut(time)));
      if (time < 1) {
        busy = true;
      }
      else if (!busy) {
        hold = null;
      }
    }
    else {
      scrollBy(above);
    }

    frame = busy ? window.requestAnimationFrame(move) : 0;
    if (!busy) {
      document.documentElement.classList.remove('palm-footnote-moving');
    }
  }

  function remove(gap) {
    gap.element.remove();
    gaps.splice(gaps.indexOf(gap), 1);
    if (gap.last) {
      gap.block.style.paddingBottom = '';
    }
  }

  function animate(gap, height, duration) {
    gap.from = gap.height;
    gap.to = height;
    gap.start = performance.now();
    gap.duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration;
    if (!frame) {
      document.documentElement.classList.add('palm-footnote-moving');
      frame = window.requestAnimationFrame(move);
    }
  }

  function close() {
    if (open) {
      open.ref.setAttribute('aria-expanded', 'false');
      open.element.inert = true;
      hold = null;
      animate(open, 0, CLOSE);
      open = null;
    }
  }

  function create(ref, text, anchor) {
    var element = document.createElement('span');
    element.className = 'palm-footnote';
    element.setAttribute('role', 'note');
    var content = document.createElement('span');
    content.className = 'palm-footnote__content';
    content.append.apply(content, contentOf(anchor));
    element.append(content);

    // After the number and the superscript around it, so it is next for screen readers and the keyboard.
    var after = ref;
    while (after.parentElement.matches('sup, span')) {
      after = after.parentElement;
    }
    var gap = { ref: ref, text: text, block: ref.closest(BLOCKS), element: element, content: content, height: 0 };
    fit(gap);
    after.after(element);
    gap.last = isLast(gap);
    gaps.push(gap);
    return gap;
  }

  function show(ref, text, anchor) {
    close();
    // Clicked again while closing: open it from where it is.
    var gap = gaps.find(function (other) { return other.ref === ref; }) || create(ref, text, anchor);
    open = gap;
    gap.element.inert = false;
    ref.setAttribute('aria-expanded', 'true');

    var limit = window.innerHeight;
    document.querySelectorAll(BOTTOM_BARS).forEach(function (bar) {
      var rect = bar.getBoundingClientRect();
      if (rect.height > 0 && rect.top > window.innerHeight / 3) {
        limit = Math.min(limit, rect.top);
      }
    });
    var height = gap.content.offsetHeight;
    var top = ref.getBoundingClientRect().top;
    var hidden = gap.element.getBoundingClientRect().top + height + EDGE - limit;
    // The number stays below the fixed header.
    var room = top - parseFloat(getComputedStyle(ref).scrollMarginTop);
    animate(gap, height, OPEN);
    hold = { ref: ref, top: top, distance: Math.max(0, Math.min(hidden, room)), start: gap.start, duration: gap.duration };
    Drupal.announce(gap.content.textContent.trim());
  }

  /**
   * The reader scrolls while the page moves: from now on it follows the reader.
   */
  function release() {
    hold = null;
  }

  Drupal.behaviors.palmFootnotes = {
    attach: function (context) {
      once('palm-footnotes', '.palm-has-footnotes .field--name-body', context).forEach(function (text) {
        text.querySelectorAll(REFERENCES).forEach(function (ref) {
          var anchor = anchorOf(ref, text);
          if (!anchor || anchor === ref) {
            return;
          }
          ref.classList.add('palm-footnote-number');
          ref.setAttribute('aria-expanded', 'false');
          ref.addEventListener('click', function (event) {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
              return;
            }
            event.preventDefault();
            if (open && open.ref === ref) {
              close();
            }
            else {
              show(ref, text, anchor);
            }
          });
        });
      });

      once('palm-footnotes-page', 'html', context).forEach(function () {
        document.addEventListener('click', function (event) {
          // Not after selecting text.
          if (open && !open.element.contains(event.target) && !open.ref.contains(event.target) && window.getSelection().isCollapsed) {
            close();
          }
        });
        document.addEventListener('keydown', function (event) {
          if (event.key === 'Escape') {
            close();
          }
        });
        window.addEventListener('wheel', release, { passive: true });
        window.addEventListener('touchmove', release, { passive: true });
        window.addEventListener('resize', function () {
          if (open) {
            fit(open);
            animate(open, open.content.offsetHeight, 0);
          }
        });
      });
    }
  };
})(Drupal, once);
