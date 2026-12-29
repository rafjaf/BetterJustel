globalThis.BJ = globalThis.BJ || {};

(() => {
	"use strict";
	const clean = node => node?.textContent.replace(/\s+/g, " ").trim() || "";
	const links = root => Array.from(root.querySelectorAll("a[href]"));
	const resolve = (a, base) => BJ.legislativeURL(a.getAttribute("href"), base);
	const unique = items => Array.from(new Map(items.map(item => [item.url, item])).values());
	const reflex = "http://reflex.raadvst-consetat.be/reflex/";
	const chrono = (id, tab) => reflex + "?page=chrono&c=detail_get&d=detail&docid=" + id + "&tab=" + tab + "&lang=fr";
	// Published PDF object IDs from the 3-27 dossier table. These are not
	// sequential. Use them only when neither copy of the table is readable.
	const senateObjects = new Map([
		["3-27", [50331657, 50332206, 50332394, 50332458, 50332482, 50332538,
			50332607, 50332608, 50332636, 50332834, 50332912, 50332876]]
	]);
	const cache = new Map();
	const queue = [];
	let active = 0;
	let generation = 0;

	BJ.resetLegislativeRequests = () => { generation++; cache.clear(); };

	// Limit downloads and PDF processing across *all* open articles in a tab.
	// Keep only a small working set, including shared in-flight promises.
	function next() {
		if (!queue.length || active >= 2) { return; }
		active++;
		queue.shift()().finally(() => { active--; next(); });
	}

	async function download(url) {
		const request = url => chrome.runtime.sendMessage({action: "legislativeDocument", url});
		const response = await request(url);
		const target = new URL(url);
		const record = BJ.senateRecord(target);
		if (!record || response?.pdf || (record.startsWith("dossier:") &&
			/MIvalObj=\d+|publications\/viewPub/i.test(response?.html))) { return response; }

		// A verification page can also have HTTP status 200. Request the
		// exact raw capture so PDF page numbers and relative links survive.
		const available = await request("https://archive.org/wayback/available?url=" + encodeURIComponent(url));
		let capture;
		try { capture = JSON.parse(available?.html).archived_snapshots.closest; }
		catch (_) { /* Request a nearest-date replay if the index is offline. */ }
		let snapshot;
		if (capture?.available && capture.status === "200" && typeof capture.url === "string") {
			snapshot = BJ.legislativeURL(capture.url.replace(/^http:/, "https:").replace(/\/web\/(\d{14})\//, "/web/$1id_/"));
		} else if (!available?.html) {
			const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
			snapshot = "https://web.archive.org/web/" + timestamp + "id_/" + url;
		}
		const sameRecord = href => {
			const original = BJ.archivedSenateURL(href);
			return original && BJ.senateRecord(original) === record;
		};
		if (!sameRecord(snapshot)) { return response; }
		const archived = await request(snapshot);
		if (sameRecord(BJ.legislativeURL(archived?.url))) { return archived; }
		return {...response, snapshot};
	}

	async function read(url, progress) {
		const response = await download(url);
		if (response?.pdf) {
			const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(response.pdf) :
				Uint8Array.from(atob(response.pdf), c => c.charCodeAt(0));
			const pages = await BetterJustelPDF.extract(bytes, progress);
			if (!pages.some(p => /\p{L}{3}/u.test(p))) { throw new Error("No searchable text"); }
			return {pages, url: response.url || url};
		}
		if (!response?.html || (response.snapshot && BJ.senateRecord(new URL(url))?.startsWith("pdf:"))) {
			throw Object.assign(new Error(response?.error || "No document"), {snapshot: response?.snapshot});
		}
		// Inert template: never execute external code or load embedded resources.
		const template = document.createElement("template");
		template.innerHTML = response.html;
		const root = template.content;
		root.querySelectorAll("script,style,noscript,iframe").forEach(el => el.remove());
		return {root, url: response.url};
	}

	function load(url, progress) {
		if (cache.has(url)) { return cache.get(url); }
		const current = generation;
		const promise = new Promise((resolve, reject) => {
			queue.push(async () => {
				try {
					if (current !== generation) { throw new Error("Search reset"); }
					resolve(await read(url, progress));
				} catch (error) {
					if (current === generation) { cache.delete(url); }
					reject(error);
				}
			});
			next();
		});
		cache.set(url, promise);
		if (cache.size > 64) { cache.delete(cache.keys().next().value); }
		return promise;
	}

	function justelText(root, number) {
		const marker = Array.from(root.querySelectorAll("a[name]")).find(a =>
			a.name.toLowerCase().replace(/^art\.\s*/, "").replace(/^1er$/, "1") === number.toLowerCase());
		if (!marker) { return ""; }
		const text = [];
		for (let n = marker.nextSibling; n; n = n.nextSibling) {
			if (n.matches?.("a[name]")) { break; }
			text.push(n.textContent);
		}
		return text.join(" ").split(/-{5,}/)[0].trim();
	}

	function referrals(root) {
		const rows = new Map();
		for (const cell of root.querySelectorAll("td[onclick],a[href]")) {
			const attr = cell.getAttribute("onclick") || cell.getAttribute("href");
			const id = attr.match(/\?page=parlement&[^'"]*?\bdocid=(\d+)/)?.[1];
			if (!id || rows.has(id)) { continue; }
			const row = cell.closest("tr");
			const cells = row ? Array.from(row.cells, clean) : [clean(cell)];
			rows.set(id, {label: cells[0] + " " + (cells[2] || ""),
				url: reflex + "?page=parlement&c=detail_get&d=detail&docid=" + id + "&lang=fr"});
		}
		return Array.from(rows.values());
	}

	async function origin(source) {
		let ref = source.reflex;
		if (!ref || source.amending) {
			const {root} = await load(source.url);
			ref = links(root).map(a => resolve(a, source.url)).find(u => u?.startsWith(reflex));
			if (source.amending) {
				// Search for the provision that changed the law, not for the
				// entire consolidated article, which can include later changes.
				const text = justelText(root, source.number);
				if (text) { source.text = text; }
			}
		}
		if (!ref) { throw new Error("No refLex link"); }
		const id = new URL(ref).searchParams.get("docid");
		if (!/^\d+$/.test(id)) { throw new Error("Invalid refLex link"); }
		const parliament = await load(chrono(id, "parlement"));
		const rows = referrals(parliament.root);
		if (rows.length) { return rows; }

		// A codified text can have its own Chrono record but no Parlement
		// tab. Restrict Analyse to the modifying law on the promulgation date.
		const analysis = await load(chrono(id, "articles"));
		const dates = links(analysis.root).filter(a => clean(a) === source.date?.split("-").reverse().join("/"));
		// Books of the same code can be enacted on the same day. refLex
		// puts the full title of each enabling law on the date's table cell.
		const book = source.number.match(/^(\d+)\.\d/)?.[1];
		const matching = book && dates.filter(a =>
			a.closest("[title]")?.title.match(/\blivre\s+(\d+)(?:er)?\b/i)?.[1] === book);
		const candidates = matching?.length ? matching : dates;
		const ids = new Set(candidates.map(a => new URL(a.getAttribute("href"), reflex).searchParams.get("docid")));
		for (const other of ids) {
			if (other === id || !/^\d+$/.test(other)) { continue; }
			const related = referrals((await load(chrono(other, "parlement"))).root);
			if (related.length) { source.wrapped = true; return related; }
		}
		return [];
	}

	function classify(title) {
		if (/^amendement/i.test(title)) { return "amendment"; }
		if (/rapport/i.test(title)) { return "report"; }
		if (/amendement/i.test(title)) { return "amendment"; }
		if (/avis/i.test(title)) { return "opinion"; }
		if (/annexe/i.test(title)) { return "annex"; }
		if (/adopt|texte amend|projet amend|d.cision de se rallier/i.test(title)) { return "adopted"; }
		return "bill";
	}

	function publication(url, name, title) {
		const kind = classify(title);
		const type = {bill: /documents joints/i.test(title) ? "Document joint" : /proposition/i.test(title) ? "Proposition" : "Projet", report: "Rapport",
			amendment: "Amendements", opinion: "Avis", adopted: "Texte adopté", annex: "Annexe"}[kind];
		return {label: name + " · " + type, url, kind, transmitted: /transmis|.voqu. par le s.nat/i.test(title),
			joined: /documents joints/i.test(title), referral: /rapport\s*\(renvoi\)/i.test(title)};
	}

	// A Chambre RAPPORT (RENVOI) points to the shared reports filed under
	// another dossier. Only follow explicit document references on that sheet.
	function sharedReports(doc) {
		const reports = new Map();
		const origin = new URL(doc.url).origin;
		for (const match of doc.pages[0].matchAll(/\bDOC\s+(\d{2})\s+(\d{4})\s*\/\s*(\d{3})\b/gi)) {
			const [, leg, dossier, sequence] = match;
			const code = leg + "K" + dossier + sequence;
			if (doc.url.toUpperCase().endsWith(code + ".PDF")) { continue; }
			const url = origin + "/FLWB/PDF/" + leg + "/" + dossier + "/" + code + ".pdf";
			reports.set(url, publication(url, code, "Rapport"));
		}
		return [...reports.values()];
	}

	function chamber(root, base, result, docs) {
		for (const a of links(root)) {
			const href = a.getAttribute("href");
			if (!/\/FLWB\/PDF\/|senat[e]?\.be/i.test(href)) { continue; }
			const url = resolve(a, base);
			if (!url) { continue; }
			const row = clean(a.closest("tr") || a);
			const code = url.match(/\/(\d+[KS]\d+)\.pdf/i)?.[1];
			if (code) {
				if (/documents lies art/i.test(row)) { continue; }
				if (!docs.has(url)) { docs.set(url, publication(url, code, row)); }
				continue;
			}
			const params = new URL(url).searchParams;
			const leg = params.get("LEG"), nr = params.get("NR");
			if (!/senat/i.test(url)) { continue; }
			if (params.get("MIval") !== "dossier") {
				docs.set(url, publication(url, "Sénat " + clean(a), row));
			} else if (leg && nr) {
				const label = "Sénat " + leg + "-" + nr;
				result.dossiers.push({label, url});
				const seq = clean(a).match(/(\d{3})$/)?.[1];
				if (!seq) { continue; }
				// Older Chambre entries point every numbered subdocument to
				// one dossier. Retain the individual publication references.
				const direct = new URL(url);
				direct.searchParams.set("MIval", "publications/viewPub.html");
				direct.searchParams.set("COLL", "S");
				direct.searchParams.set("VOLGNR", String(+seq));
				result.senate.set(label + "/" + +seq, publication(direct.href, label + "/" + +seq, row));
			}
		}
	}

	function senate(root, base, docs, references) {
		let found = false;
		// The numbered link opens HTML. The adjacent image-only link has
		// the PDF object id, which cannot be derived from the dossier number.
		for (const row of root.querySelectorAll("tr")) {
			const cell = row.cells[0];
			const id = clean(cell).match(/^(?:S\.\s*)?(\d+\s*-\s*\d+\/\d+)$/)?.[1];
			if (!id) { continue; }
			const urls = links(cell).map(a => resolve(a, base)).filter(u => u && /senat/i.test(u));
			const pdf = urls.find(u => /MIvalObj=\d+/i.test(u));
			const html = urls.find(u => /publications/i.test(u));
			if (!pdf && !html) { continue; }
			const doc = publication(pdf || html, "Sénat " + id, clean(row.cells[1]));
			if (pdf && html) { doc.fallback = html; }
			references.delete("Sénat " + id);
			docs.set(doc.url, doc);
			found = true;
		}
		return found;
	}

	function federation({root, url}, docs) {
		// PFWB uses an intermediate page per document. "Consulter le
		// document" links to the PDF on a separate archive host.
		const main = links(root).map(a => resolve(a, url)).find(u => u?.startsWith("https://archive.pfwb.be/"));
		const title = clean(root.querySelector("h1"));
		if (main) { docs.set(main, publication(main, "FWB " + (title.split(" - ").pop() || "Décret"), title)); }
		for (const a of links(root)) {
			const link = resolve(a, url);
			const id = link?.match(/\/document-(?:rapp|amendcom|amendsce|avis)-([0-9]+)$/)?.[1];
			if (!id || link === url || docs.has(link)) { continue; }
			docs.set(link, {...publication(link, "FWB " + id, clean(a)), intermediate: true});
		}
	}

	async function region(page, docs) {
		let {root, url} = page;
		const detail = links(root).find(a => /p=doc-recherche-det/.test(a.getAttribute("href")));
		if (detail) {
			const target = resolve(detail, url);
			if (target) { ({root, url} = await load(target)); }
		}
		for (const a of links(root)) {
			const href = resolve(a, url);
			if (!href || !/\/(?:DECRET|doc)\/.*\.pdf/i.test(href)) { continue; }
			const pdf = href.split("#")[0].replace(/\/IMAGES.pdf$/i, "/images.pdf");
			if (docs.has(pdf)) { continue; }
			const label = clean(a).replace(/\s*\(PDF\)$/, "");
			const title = clean(a.closest("li")?.querySelector("h5") || a.closest("tr") || a.parentElement).slice(0, 250);
			const doc = publication(pdf, label, title);
			docs.set(pdf, doc);
		}
	}

	async function discover(source, result) {
		const rows = await origin(source);
		const docs = new Map();
		for (const row of rows.slice(0, 12)) {
			try {
				const {root} = await load(row.url);
				const link = links(root).find(a => /sur le site de l.assembl/i.test(clean(a)));
				const url = link && resolve(link, row.url);
				result.dossiers.push({url: url || row.url, label: row.label});
				if (!url) { result.partial = true; }
			} catch (_) { result.partial = true; result.dossiers.push(row); }
		}
		if (!rows.length || rows.length > 12) { result.partial = true; }
		const visited = new Set();
		// Read Chamber publications first, including its Senate and joint references.
		result.dossiers.sort((a, b) => Number(/s.nat/i.test(a.label)) - Number(/s.nat/i.test(b.label)));
		for (const dossier of result.dossiers) {
			const {url} = dossier;
			if (visited.has(url) || url.startsWith(reflex)) { continue; }
			visited.add(url);
			try {
				const page = await load(url);
				if (/senat/i.test(url)) {
					if (!senate(page.root, url, docs, result.senate)) { cache.delete(url); result.partial = true; }
				} else if (/dekamer|lachambre/.test(url)) {
					chamber(page.root, url, result, docs);
				} else if (url.includes("www.pfwb.be")) { federation(page, docs); }
				else { await region(page, docs); }
			} catch (_) { result.partial = true; }
		}
		result.dossiers = unique(result.dossiers);
		for (const [label, doc] of result.senate) {
			const [, dossier, sequence] = label.match(/^Sénat (\d+-\d+)\/(\d+)$/) || [];
			const id = senateObjects.get(dossier)?.[Number(sequence) - 1];
			if (!id) { continue; }
			const url = "https://www.senate.be/www/webdriver?MItabObj=pdf&MIcolObj=pdf&MInamObj=pdfid&MItypeObj=application/pdf&MIvalObj=" + id;
			docs.set(url, {...doc, url, fallback: doc.url});
			result.senate.delete(label);
		}
		const files = [...docs.values()].filter(d => d.kind !== "adopted");
		if (!files.length || files.length > 48) { result.partial = true; }
		return files.slice(0, 48);
	}

	async function parseDocument(doc, progress) {
		if (doc.intermediate) {
			const {root, url} = await load(doc.url);
			const pdf = links(root).map(a => resolve(a, url)).find(u => u?.startsWith("https://archive.pfwb.be/"));
			if (!pdf) { throw new Error("Missing archive link"); }
			doc = {...doc, url: pdf};
		}
		if (doc.fallback) {
			try {
				const file = await load(doc.url, progress);
				if (file.pages) { return {...doc, ...file}; }
			} catch (error) {
				// Retain the archive link for manual checking if the HTML also fails.
				doc.snapshot = error.snapshot;
			}
			doc = {...doc, url: doc.fallback};
		}
		const response = await load(doc.url, progress);
		if (response.pages) { return {...doc, ...response}; }
		if (!/senat/i.test(doc.url)) { cache.delete(doc.url); throw new Error("Expected PDF"); }
		const {url} = response;
		const root = response.root.cloneNode(true);
		const pdf = links(root).map(a => resolve(a, url)).find(u => u && /MIvalObj=|\.pdf$/i.test(u));
		if (pdf && !doc.fallback) {
			try {
				const file = await load(pdf, progress);
				if (file.pages) { return {...doc, ...file}; }
			} catch (_) { /* The HTML text may still be accessible. */ }
		}
		root.querySelectorAll("br,p,h1,h2,h3,h4,h5,li").forEach(el => el.after("\n"));
		const text = root.textContent;
		if (!/art(?:\.|icle)\s*\d/i.test(text)) { cache.delete(doc.url); throw new Error("No publication text"); }
		return {...doc, html: true, pages: [text]};
	}

	BJ.findLegislation = async function(input, progress) {
		const source = {...input};
		const current = generation;
		const result = {dossiers: [], documents: [], partial: false, senate: new Map()};
		progress("Looking up the parliamentary dossier…");
		const files = await discover(source, result);
		const documents = [];
		let cursor = 0;
		async function worker() {
			while (cursor < files.length && current === generation) {
				const index = cursor++, doc = files[index];
				const status = "Reading " + doc.label + " (" + (index + 1) + "/" + files.length + ")";
				progress(status);
				try {
					const parsed = await parseDocument(doc, (page, total) => {
						if (page === 1 || page % 10 === 0) { progress(status + " · p. " + page + "/" + total); }
					});
					if (doc.referral) {
						const reports = sharedReports(parsed);
						if (!reports.length) { result.partial = true; }
						for (const report of reports) {
							if (files.some(file => file.url === report.url)) { continue; }
							if (files.length >= 48) { result.partial = true; break; }
							files.push(report);
						}
					} else {
						documents[index] = parsed;
					}
				} catch (_) {
					result.partial = true;
				}
			}
		}
		await Promise.all([worker(), worker()]);
		const parsed = documents.filter(Boolean);
		for (const doc of parsed) {
			if (doc.kind === "bill" && /proposition de (?:loi|décret)/i.test(doc.pages[0])) {
				doc.label = doc.label.replace(/ · (?:Document joint|Projet)$/, " · Proposition");
			}
		}
		result.documents = BJ.matchLegislation(source, parsed);
		// If Senate access fails, keep links from the Chamber for manual
		// consultation. Do not claim to have identified a matching page.
		for (const [i, doc] of files.entries()) {
			if (!documents[i] && new URL(doc.url).hostname === "www.senate.be") {
				result.senate.set(doc.label, doc);
			}
		}
		for (const doc of result.senate.values()) {
			if (doc.kind !== "adopted") {
				result.dossiers.push({label: doc.label, url: doc.url, snapshot: doc.snapshot, unverified: true});
			}
		}
		delete result.senate;
		return result;
	};
})();
