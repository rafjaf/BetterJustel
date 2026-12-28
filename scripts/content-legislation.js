window.BJ = window.BJ || {};

(() => {
	"use strict";

	const justel = "https://www.ejustice.just.fgov.be";
	const cacheSchema = 1;
	const cachePrefix = eli => "better-justel-legislation:" + eli + ":";
	const resetKey = eli => "archive-reset-" + eli;
	const actTypes = {L: "Loi", D: "Décret", DCG: "Décret", DRW: "Décret", DGV: "Décret",
		DCFL: "Décret", DCFR: "Décret", ORD: "Ordonnance"};
	const articleNumber = "[A-Z]*\\.?\\d+\\w*(?:[./:\\-]\\d+\\w*)*|[IVXL]+|unique";
	const articleLabel = new RegExp("^\\s*Art(?:\\.|icle)\\s*(" + articleNumber + ")(?:\\.|(?<=unique)\\b)", "i");
	const amendment = new RegExp("<([^<>]*?)\\b(" + Object.keys(actTypes).join("|") + ")\\s+(\\d{4}-\\d{2}-\\d{2})/(\\w+)\\s*,\\s*art(?:icles?|\\.)?\\s*(" + articleNumber + ")(?![\\w/])[^<>]*>", "gi");

	function normalizedArticle(number) {
		return number.replace(/^1er$/i, "1");
	}

	function readActInfo(info) {
		const template = document.createElement("template");
		template.innerHTML = info || "";
		for (const link of template.content.querySelectorAll("a[href]")) {
			const url = BJ.legislativeURL(link.getAttribute("href"));
			if (url && new URL(url).hostname === "reflex.raadvst-consetat.be") { return url; }
		}
	}

	function sourceURL(href) {
		const safe = BJ.legislativeURL(href, justel + "/cgi_loi/");
		if (!safe || !safe.startsWith(justel + "/")) { return; }
		const url = new URL(safe);
		url.hash = "";
		return url.href;
	}

	BJ.legislativeSources = function(act, node, reflex = readActInfo(act.info)) {
		const article = node.text.match(articleLabel);
		if (!article) { return []; }
		const originalNumber = normalizedArticle(article[1]);
		const template = document.createElement("template");
		template.innerHTML = node.content;
		const refLinks = new Map(Array.from(template.content.querySelectorAll("a[href]"),
			a => [a.textContent.trim(), sourceURL(a.getAttribute("href"))]).filter(([, url]) => url));
		const annotations = Array.from(template.content.querySelectorAll("a[title]"));
		template.content.querySelectorAll("br").forEach(br => br.replaceWith("\n"));
		template.content.querySelectorAll("div, p, li").forEach(el => el.append("\n"));
		const articleText = template.content.textContent;
		const headingLength = articleText.match(articleLabel)?.[0].length || 0;
		const remainder = articleText.slice(headingLength);
		const leadingReference = remainder.trimStart().match(/^<[^<>]+>/)?.[0];
		const [body, footnotes] = remainder.split(/\s*-{5,}/, 2);
		const openingMarker = body.match(/^\s*\[\s*(\d+)\b/)?.[1];
		const closingMarker = body.match(/\]\s*(\d+)\s*[."]?\s*$/)?.[1];
		const outerReferences = new Set([leadingReference]);
		// Justel also uses paired brackets for insertions. An insertion contained
		// in one paragraph should still leave the original article in the search.
		if (openingMarker && openingMarker === closingMarker) {
			for (const link of annotations) {
				if (link.textContent.trim() === openingMarker) { outerReferences.add(link.title); }
			}
			for (const [, marker, reference] of (footnotes || "").matchAll(/\((\d+)\)\s*(<[^<>]+>)/g)) {
				if (marker === openingMarker) { outerReferences.add(reference); }
			}
		}
		template.content.querySelectorAll("sup, .subpar").forEach(el => el.remove());
		const text = template.content.textContent
			.replace(/\s*-{5,}[\s\S]*$/, "")
			.replace(/<[^<>]+>/g, " ")
			.replace(/[\[\]]/g, "")
			.replace(/\s+/g, " ").trim();

		const references = new Map();
		const allReferences = [articleText, ...annotations.map(link => link.title)].join("\n");
		for (const [marker, kind, type, date, suffix, citedNumber] of allReferences.matchAll(amendment)) {
			const reference = date + "/" + suffix;
			const number = normalizedArticle(citedNumber);
			const url = refLinks.get(reference) || justel + "/cgi_loi/article.pl?language=fr&lg_txt=f&cn_search=" +
				encodeURIComponent(reference.replace(/[-/]/g, ""));
			const key = reference + ":" + number.toLowerCase();
			const insertion = outerReferences.has(marker) && /^\s*ins[ée]r[ée]e?\s+par\s*$/i.test(kind);
			const label = (insertion ? "Insertion" : "Amendment") + " · " + actTypes[type.toUpperCase()] + " " + reference;
			if (!references.has(key) || insertion) {
				references.set(key, {url, date, number, text, originalNumber, amending: true, label, reference, insertion});
			}
		}

		const sources = [...references.values()];
		if (!sources.some(source => source.insertion)) {
			sources.push({url: sourceURL(act.eli), date: act.date, reflex, number: originalNumber, text, originalNumber,
				amending: false, reference: act.eli, label: "Original act" + (act.date ? " · " + act.date : "")});
		}
		return sources.filter(source => source.url).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
	};

	function readCache(key) {
		try { return JSON.parse(localStorage.getItem(key)); }
		catch (_) { return null; }
	}

	function writeCache(key, value) {
		try { localStorage.setItem(key, JSON.stringify(value)); }
		catch (_) {}
	}

	BJ.clearLegislativeCache = function(eli) {
		BJ.resetLegislativeRequests?.();
		try {
			const prefix = cachePrefix(eli);
			for (let i = localStorage.length - 1; i >= 0; i--) {
				const key = localStorage.key(i);
				if (key?.startsWith(prefix)) { localStorage.removeItem(key); }
			}
		} catch (_) {}
	};

	function validLinks(links) {
		if (!Array.isArray(links)) { return []; }
		return links.flatMap(link => {
			const url = BJ.legislativeURL(link?.url);
			if (!url || typeof link?.label !== "string") { return []; }
			return [{label: link.label, url, passages: link.passages, unverified: link.unverified === true}];
		});
	}

	function normalizeResult(result) {
		return {
			dossiers: validLinks(result.dossiers).map(({label, url, unverified}) => ({label, url, unverified})),
			documents: validLinks(result.documents).map(({label, url, passages}) => ({
				label, url, passages: validLinks(passages).map(({label, url}) => ({label, url}))
			})),
			partial: Boolean(result.partial)
		};
	}

	function mergePartialResults(previous, latest) {
		if (!previous || !latest.partial) { return latest; }
		const byURL = items => new Map(items.map(item => [item.url, item]));
		const documents = byURL(previous.documents);
		for (const document of latest.documents) {
			const passages = byURL([...(documents.get(document.url)?.passages || []), ...document.passages]);
			documents.set(document.url, {...document, passages: [...passages.values()]});
		}
		const dossiers = byURL([...previous.dossiers, ...latest.dossiers]);
		return {partial: true, dossiers: [...dossiers.values()], documents: [...documents.values()]};
	}

	function linked(item) {
		const link = document.createElement("a");
		link.textContent = item.label;
		link.href = item.url;
		link.target = "_blank";
		link.rel = "noopener noreferrer";
		return link;
	}

	function list(items, render) {
		const ul = document.createElement("ul");
		for (const item of items) {
			const li = document.createElement("li");
			render(li, item);
			ul.append(li);
		}
		return ul;
	}

	function renderResult(content, result) {
		content.replaceChildren();
		const dossiers = result.dossiers.filter(d => !d.unverified);
		const manual = result.dossiers.filter(d => d.unverified);
		if (dossiers.length) {
			const p = document.createElement("p");
			p.append(dossiers.length === 1 ? "Parliamentary dossier " : "Parliamentary dossiers ");
			for (const [i, dossier] of dossiers.entries()) {
				if (i) { p.append(" · "); }
				p.append(linked(dossier));
			}
			content.append(p);
		}
		if (result.documents.length) {
			content.append(list(result.documents, (li, item) => {
				li.append(linked(item));
				if (!item.passages.length) { return; }
				li.append(" — ");
				for (const [i, passage] of item.passages.entries()) {
					if (i) { li.append(", "); }
					li.append(linked(passage));
				}
			}));
		}
		if (manual.length) {
			const details = document.createElement("details");
			const summary = document.createElement("summary");
			summary.textContent = "Senate documents to check manually (" + manual.length + ")";
			details.append(summary, list(manual, (li, item) => li.append(linked(item))));
			content.append(details);
		}
		if (!result.documents.some(doc => doc.passages.length)) {
			const p = document.createElement("p");
			p.textContent = result.partial ? "No matching pages found so far." : "No matching pages found.";
			content.append(p);
		}
	}

	BJ.legislationModule = function(ctx) {
		const panels = new Map();
		let revision = 0;

		function reset(eli) {
			BJ.clearLegislativeCache(eli);
			revision++;
			for (const clear of panels.values()) { clear(); }
		}

		chrome.storage?.onChanged?.addListener((changes, area) => {
			const eli = ctx.act.eli;
			if (area === "local" && Object.hasOwn(changes, resetKey(eli))) { reset(eli); }
		});

		async function readReset(eli) {
			try { return await ctx.getStorage(resetKey(eli)) || 0; }
			catch (_) { return undefined; }
		}

		function addPanel(article, node, reflex) {
			const {eli, lastUpdate} = ctx.act;
			const details = document.createElement("details");
			details.className = "article-legislation";
			const summary = document.createElement("summary");
			summary.textContent = "Legislative history";
			const body = document.createElement("section");
			body.className = "article-legislation-body";
			details.append(summary, body);
			article.insertBefore(details, article.querySelector(":scope > .caselaw-block"));
			let sources, groups, status, retry;
			let results = [];
			let running = false, started = false;
			const key = cachePrefix(eli) + normalizedArticle(node.text.match(articleLabel)[1]) + ":" + node.id;

			function renderSources() {
				const note = document.createElement("p");
				note.textContent = "Matches are estimated from the wording and numbering of each draft. Check the linked passages against the original documents.";
				status = document.createElement("p");
				status.setAttribute("role", "status");
				status.className = "article-legislation-status";
				body.append(note, status);

				const acts = new Map();
				groups = sources.map(source => {
					let section = acts.get(source.reference);
					if (!section) {
						section = document.createElement("section");
						section.className = "article-legislation-source";
						const heading = document.createElement("h3");
						heading.append(linked(source));
						section.append(heading);
						body.append(section);
						acts.set(source.reference, section);
					}
					const subsection = document.createElement("section");
					const number = document.createElement("p");
					number.className = "article-legislation-number";
					number.textContent = "Article " + source.number;
					const output = document.createElement("section");
					subsection.append(number, output);
					section.append(subsection);
					return output;
				});
				retry = document.createElement("button");
				retry.type = "button";
				retry.textContent = "Retry";
				retry.hidden = true;
				retry.addEventListener("click", () => search(true));
				body.append(retry);
			}

			async function search(isRetry = false) {
				if (running) { return; }
				const currentRevision = revision;
				if (!started) {
					sources = BJ.legislativeSources(ctx.act, node, reflex);
					renderSources();
				}
				started = true;
				running = true;
				retry.hidden = true;
				status.textContent = "Looking up parliamentary documents…";
				const fingerprint = JSON.stringify([lastUpdate, node.text, sources.map(({text, ...source}) => source)]);
				const generation = await readReset(eli);
				if (currentRevision !== revision) { return; }
				const cache = generation === undefined ? null : readCache(key);
				if (cache?.schema === cacheSchema && cache.generation === generation
					&& cache.fingerprint === fingerprint && Array.isArray(cache.results)) {
					sources.forEach((_, i) => {
						const saved = cache.results[i];
						if (saved && !results[i]) {
							results[i] = normalizeResult(saved);
							renderResult(groups[i], results[i]);
						}
					});
				}

				for (const [i, source] of sources.entries()) {
					if (results[i] && (!results[i].partial || !isRetry)) { continue; }
					status.textContent = `Searching parliamentary documents (${i + 1}/${sources.length})…`;
					try {
						const result = await BJ.findLegislation(source, message => {
							if (currentRevision === revision && message) { status.textContent = `${i + 1}/${sources.length} · ${message}`; }
						});
						if (currentRevision !== revision) { return; }
						results[i] = mergePartialResults(results[i], normalizeResult(result));
						renderResult(groups[i], results[i]);
						// Save completed acts immediately. A later amendment can take
						// much longer, and the reader may navigate away meanwhile.
						const latestReset = await readReset(eli);
						if (currentRevision !== revision) { return; }
						if (generation !== undefined && generation === latestReset) {
							const saved = results.map(r => r && (!r.partial || r.dossiers.length || r.documents.length) ? r : null);
							if (saved.some(Boolean)) {
								writeCache(key, {schema: cacheSchema, generation, fingerprint, results: saved});
							}
						}
					} catch (_) {
						if (currentRevision !== revision) { return; }
						if (!results[i]) { groups[i].textContent = "Could not load parliamentary documents for this source."; }
					}
				}
				const incomplete = sources.some((_, i) => !results[i] || results[i].partial);
				status.textContent = incomplete ? "Some results are incomplete. Retry to search those sources again."
					: sources.length ? "" : "No legislative sources were identified.";
				retry.hidden = !incomplete;
				running = false;
			}

			details.addEventListener("toggle", () => {
				if (details.open && !started) { void search(); }
			});
			panels.set(article, () => {
				details.open = false;
				running = false;
				started = false;
				results = [];
				body.replaceChildren();
			});
		}

		function setupLegislativeHistory() {
			if (!/^(?:loi|d[ée]cret|ordonnance)(?:[-_].+)?$/i.test(ctx.act.type || "") || typeof BJ.findLegislation !== "function") { return; }
			const reflex = readActInfo(ctx.act.info);
			function visit(nodes) {
				for (const node of nodes) {
					if (node.type === "article" && articleLabel.test(node.text)) {
						const article = document.getElementById("anchor_" + node.id);
						if (article && !panels.has(article)) { addPanel(article, node, reflex); }
					}
					if (node.children) { visit(node.children); }
				}
			}
			visit(ctx.act.content);
		}

		return {setupLegislativeHistory};
	};
})();
