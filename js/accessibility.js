/**
 * @file plugins/blocks/accessibility/js/accessibility.js
 *
 * Copyright (c) 2026 OJSBR (https://ojsbr.com)
 * Distributed under the GNU GPL v3. For full terms see the file docs/COPYING.
 *
 * Accessibility block: zoom and high contrast, remembered in the browser.
 *
 * The preferences are applied only on pages that show the block, so a reader
 * can always reach the reset button of whatever mode is on.
 */

(function () {
	"use strict";
	var ZOOM_KEY = "ojsbrA11yZoom";
	var CONTRAST_KEY = "ojsbrA11yContrast";
	var MIN = 100, MAX = 200, STEP = 10, DEFAULT = 100;

	function store(key, value) {
		try { window.localStorage.setItem(key, value); } catch (e) {}
	}
	function load(key, fallback) {
		try { var v = window.localStorage.getItem(key); return v === null ? fallback : v; }
		catch (e) { return fallback; }
	}

	function getZoom() {
		var z = parseInt(load(ZOOM_KEY, DEFAULT), 10);
		if (isNaN(z) || z < MIN) { z = MIN; }
		if (z > MAX) { z = MAX; }
		return z;
	}

	// Zoom scales the root font size (and the body's, kept in proportion), so a theme
	// that sizes text and spacing in rem or em, like the default theme, reflows the
	// enlarged page inside the window instead of growing it sideways. Text that a theme
	// fixes in px (Bootstrap 3 headings and buttons, menus in Health Sciences, Classic
	// and Pragma) does not follow the root, so it gets its own size, scaled by the same
	// factor. A theme whose text mostly does not follow gets CSS zoom instead.
	var base = null;
	var patched = [];
	var SAMPLE = "h1, h2, h3, h4, p, li, a, td, label";
	var SKIP = {SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, BR: 1, IMG: 1, SVG: 1, PATH: 1, IFRAME: 1, VIDEO: 1, CANVAS: 1};
	var FIELDS = {INPUT: 1, SELECT: 1, TEXTAREA: 1, BUTTON: 1};

	function px(el) {
		return parseFloat(window.getComputedStyle(el).fontSize) || 0;
	}

	function sample() {
		var list = document.querySelectorAll(SAMPLE), out = [];
		for (var i = 0; i < list.length && out.length < 200; i++) {
			if (list[i].closest(".block_accessibility")) { continue; }
			out.push(list[i]);
		}
		return out;
	}

	// Every element that shows text of its own, hidden ones included (menus that
	// open later), plus form fields.
	function textElements() {
		var all = document.body ? document.body.getElementsByTagName("*") : [], out = [];
		for (var i = 0; i < all.length; i++) {
			var el = all[i], tag = el.tagName.toUpperCase();
			if (SKIP[tag]) { continue; }
			if (FIELDS[tag]) { out.push(el); continue; }
			for (var n = el.firstChild; n; n = n.nextSibling) {
				if (n.nodeType === 3 && n.nodeValue.trim()) { out.push(el); break; }
			}
		}
		return out;
	}

	function clearZoom() {
		var html = document.documentElement;
		html.style.zoom = "";
		html.style.fontSize = "";
		if (document.body) { document.body.style.fontSize = ""; }
		// Give back any font size of the page's own that was overridden.
		for (var i = 0; i < patched.length; i++) {
			var p = patched[i];
			if (p.value) {
				p.el.style.setProperty("font-size", p.value, p.priority);
			} else {
				p.el.style.removeProperty("font-size");
			}
		}
		patched = [];
	}

	function measure() {
		clearZoom();
		var els = sample(), sizes = [], text = textElements(), textSizes = [], i;
		for (i = 0; i < els.length; i++) { sizes.push(px(els[i])); }
		for (i = 0; i < text.length; i++) { textSizes.push(px(text[i])); }
		base = {
			root: parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16,
			body: document.body ? px(document.body) : 0,
			els: els,
			sizes: sizes,
			text: text,
			textSizes: textSizes
		};
	}

	function hasGrown(before, now, factor) {
		return now > before * (1 + (factor - 1) / 2);
	}

	// Share of the sampled text that actually grew with the root font size.
	function grown(factor) {
		var n = 0;
		for (var i = 0; i < base.els.length; i++) {
			if (base.sizes[i] && hasGrown(base.sizes[i], px(base.els[i]), factor)) { n++; }
		}
		return base.els.length ? n / base.els.length : 1;
	}

	// Text that stayed at its size gets the size it should have. All sizes are read
	// before any is written, so the page is restyled once.
	function scaleFixedText(factor) {
		var now = [], i;
		for (i = 0; i < base.text.length; i++) { now.push(px(base.text[i])); }
		for (i = 0; i < base.text.length; i++) {
			var el = base.text[i], was = base.textSizes[i];
			if (!was || hasGrown(was, now[i], factor)) { continue; }
			patched.push({
				el: el,
				value: el.style.getPropertyValue("font-size"),
				priority: el.style.getPropertyPriority("font-size")
			});
			el.style.setProperty("font-size", (was * factor) + "px", "important");
		}
	}

	function applyZoom(z) {
		var html = document.documentElement;
		if (base === null && z === DEFAULT) {
			// Nothing to undo on a page that was never zoomed.
			html.classList.remove("ojsbr-a11y-zoomed");
			store(ZOOM_KEY, z);
			return;
		}
		if (base === null) { measure(); }
		clearZoom();
		if (z !== DEFAULT) {
			var factor = z / 100;
			html.style.fontSize = (base.root * factor) + "px";
			if (document.body && base.body) {
				document.body.style.fontSize = (base.body / base.root) + "rem";
			}
			if (grown(factor) < 0.5) {
				clearZoom();
				html.style.zoom = factor;
			} else {
				scaleFixedText(factor);
			}
		}
		html.classList.toggle("ojsbr-a11y-zoomed", z !== DEFAULT);
		store(ZOOM_KEY, z);
	}

	function applyContrast(on) {
		document.documentElement.classList.toggle("ojsbr-a11y-contrast", on);
		store(CONTRAST_KEY, on ? "1" : "0");
	}

	// The zoom level as the page language writes a percentage ("110%", "110 %").
	function percent(z) {
		try {
			return new Intl.NumberFormat(document.documentElement.lang || undefined, {style: "percent"}).format(z / 100);
		} catch (e) {
			return z + "%";
		}
	}

	function announce(msg) {
		var el = document.querySelector(".block_accessibility .ojsbr-a11y-status");
		if (el) { el.textContent = msg || ""; }
	}
	function syncContrastButtons(on) {
		var btns = document.querySelectorAll('.block_accessibility [data-a11y-action="contrast"]');
		for (var i = 0; i < btns.length; i++) {
			btns[i].setAttribute("aria-pressed", on ? "true" : "false");
		}
	}

	var started = false;

	function start() {
		if (started || !document.querySelector(".block_accessibility")) {
			return;
		}
		started = true;
		applyZoom(getZoom());
		applyContrast(load(CONTRAST_KEY, "0") === "1");
		syncContrastButtons(document.documentElement.classList.contains("ojsbr-a11y-contrast"));

		document.addEventListener("click", function (ev) {
			var btn = ev.target.closest ? ev.target.closest("[data-a11y-action]") : null;
			if (!btn || !btn.classList.contains("ojsbr-a11y-btn")) { return; }
			ev.preventDefault();
			var action = btn.getAttribute("data-a11y-action");
			var z = getZoom();

			if (action === "zoom-in") {
				z = Math.min(MAX, z + STEP);
				applyZoom(z);
				announce(percent(z));
			} else if (action === "zoom-out") {
				z = Math.max(MIN, z - STEP);
				applyZoom(z);
				announce(percent(z));
			} else if (action === "contrast") {
				var on = !document.documentElement.classList.contains("ojsbr-a11y-contrast");
				applyContrast(on);
				syncContrastButtons(on);
			} else if (action === "reset") {
				applyZoom(DEFAULT);
				applyContrast(false);
				syncContrastButtons(false);
				announce(percent(DEFAULT));
			}
		}, false);
	}

	// Scripts usually load at the end of the page, after the sidebar: start at
	// once. A theme that loads them in the head starts when the page is parsed.
	start();
	if (!started && document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", start, false);
	}
})();
