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
	// enlarged page inside the window instead of growing it sideways. A theme whose text
	// does not follow (sizes fixed in px) gets CSS zoom instead.
	var base = null;
	var SAMPLE = "h1, h2, h3, h4, p, li, a, td, label";

	function sample() {
		var list = document.querySelectorAll(SAMPLE), out = [];
		for (var i = 0; i < list.length && out.length < 200; i++) {
			if (list[i].closest(".block_accessibility")) { continue; }
			out.push(list[i]);
		}
		return out;
	}

	function clearZoom() {
		var html = document.documentElement;
		html.style.zoom = "";
		html.style.fontSize = "";
		if (document.body) { document.body.style.fontSize = ""; }
	}

	function measure() {
		clearZoom();
		var els = sample(), sizes = [];
		for (var i = 0; i < els.length; i++) {
			sizes.push(parseFloat(window.getComputedStyle(els[i]).fontSize) || 0);
		}
		base = {
			root: parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16,
			body: document.body ? parseFloat(window.getComputedStyle(document.body).fontSize) : 0,
			els: els,
			sizes: sizes
		};
	}

	// Share of the sampled text that actually grew with the root font size.
	function grown(factor) {
		var n = 0;
		for (var i = 0; i < base.els.length; i++) {
			var now = parseFloat(window.getComputedStyle(base.els[i]).fontSize) || 0;
			if (base.sizes[i] && now > base.sizes[i] * (1 + (factor - 1) / 2)) { n++; }
		}
		return base.els.length ? n / base.els.length : 1;
	}

	function applyZoom(z) {
		if (base === null) { measure(); }
		clearZoom();
		if (z !== DEFAULT) {
			var html = document.documentElement, factor = z / 100;
			html.style.fontSize = (base.root * factor) + "px";
			if (document.body && base.body) {
				document.body.style.fontSize = (base.body / base.root) + "rem";
			}
			if (grown(factor) < 0.5) {
				clearZoom();
				html.style.zoom = factor;
			}
		}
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
