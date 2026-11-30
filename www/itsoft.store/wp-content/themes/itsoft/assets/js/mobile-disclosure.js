(() => {
	const mobile = window.matchMedia('(max-width: 767px)');
	const disclosures = Array.from(document.querySelectorAll('[data-mobile-disclosure]')).map((button) => {
		const ids = button.getAttribute('aria-controls').split(/\s+/);
		const targets = ids.map((id) => document.getElementById(id)).filter(Boolean);
		const setExpanded = (expanded) => {
			button.setAttribute('aria-expanded', String(expanded));
			targets.forEach((target) => target.toggleAttribute('data-mobile-collapsed', !expanded));
		};

		setExpanded(false);
		button.hidden = false;
		button.addEventListener('click', () => setExpanded(button.getAttribute('aria-expanded') === 'false'));

		return { button, targets, setExpanded };
	});

	function revealMobileAnchor() {
		if (!mobile.matches || !window.location.hash) return;

		let anchorId;
		try {
			anchorId = decodeURIComponent(window.location.hash.slice(1));
		} catch {
			return;
		}
		const anchor = document.getElementById(anchorId);
		if (!anchor) return;

		for (const { button, targets, setExpanded } of disclosures) {
			if (button.getAttribute('aria-expanded') === 'true' || !targets.some((target) => target.contains(anchor))) continue;

			setExpanded(true);
			requestAnimationFrame(() => anchor.scrollIntoView());
		}
	}

	revealMobileAnchor();
	window.addEventListener('hashchange', revealMobileAnchor);
	mobile.addEventListener('change', revealMobileAnchor);
})();
