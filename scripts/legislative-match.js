globalThis.BJ = globalThis.BJ || {};

(() => {
	"use strict";
	const normalize = s => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
		.replace(/[’‘]/g, "'").replace(/\u00ad/g, "").replace(/(\p{L})-\s*\n\s*(?=\p{L})/gu, "$1");
	const words = text => normalize(text).match(/[a-z0-9]+/g) || [];
	const number = s => s.toLowerCase().replace(/^(?:1er|premier)$/, "1");
	const heading = /^art(?:icle)?s?\.?\s*(premier|unique|\d+(?:er|bis|ter|quater|quinquies|sexies|septies|octies|novies|decies)?(?:[./:-]\d+\w*)*)(?:\s*(a|et|-)\s*(\d+))?\s*\.?\s*(?:\((?:nouveau|ancien|ex)[^)]*\)|[–—:-].*|\. [a-z].*)?$/;
	const amendmentAddress = /^(?:\d+[°o]\s*)?(?:(.*?\bsub article )|(dans |a |remplacer |supprimer |l'intitule de )?(?:(?:l'alinea|le texte|la version)\b[^;\n]*? de )?l'article )(\d+(?:[./:-]\d+\w*)*)(?!\w)/gm;
	const stages = {
		bill: "Projet", draft: "Avant-projet", opinion: "Avis du Conseil d’État",
		comment: "Commentaire", report: "Rapport", amendment: "Amendement",
		annex: "Annexe", adopted: "Texte adopté", overview: "Exposé général"
	};

	// PDF.js returns separate blocks for the two columns. Either language can
	// come first. Keep short headings and discard only clearly Dutch blocks.
	function french(page) {
		return page.split(/\n\s*\n/).filter(block => {
			const nl = block.match(/\b(?:het|van|een|wordt|artikel|zijn|voor|met|dat|op|aan|wet)\b/gi)?.length || 0;
			const fr = block.match(/\b(?:le|les|une|des|pour|dans|article|loi|est|sur|au|aux|du)\b/gi)?.length || 0;
			return nl < 3 || fr * 2 >= nl;
		}).join("\n");
	}

	function stageOf(line) {
		if (/^avant[- ]projet (?:de |d')/.test(line) && line.length < 50) { return "draft"; }
		if (/^avis (?:n[°o] *[\d.\/]+ )?du conseil d'etat\b/.test(line) && line.length < 85) { return "opinion"; }
		if (/^(?:projet|proposition) (?:de (?:loi|decret)|d'ordonnance)(?: speciale?)?(?: \(?[ivx]+\)?)?$/.test(line)) { return "bill"; }
		if (/^(?:expose des motifs|developpements|commentaire des articles|discussion des articles)$/.test(line)) { return "comment"; }
		if (/^(?:annexe(?: bijlage)?|texte de base(?: adapte)?)$/.test(line)) { return "annex"; }
	}

	function sections(doc) {
		const blocks = [];
		let stage = doc.kind === "bill" && !doc.transmitted ? "comment" : doc.kind;
		let current;
		let draftComment = false;
		for (const [index, raw] of doc.pages.entries()) {
			const page = index + 1;
			for (const original of french(raw).split("\n")) {
				const line = normalize(original.trim()).replace(/\s+/g, " ");
				if (!line || /^doc \d+ \d+\/\d+$/.test(line)) { continue; }
				if (doc.kind === "bill") {
					const next = stageOf(line.replace(/^(p|c|e) (?=rojet|ommentaire|xpose)/, "$1").replace(/^avant- /, "avant-"));
					if (next && (page > 1 || next !== "bill" || doc.html)) {
						draftComment = next === "comment" && (stage === "draft" || draftComment);
						stage = next;
						current = null;
					}
				}
				// Nested provisions in joint proposals can have their own caption,
				// e.g. “Art. 2071/23. Cession de gage”.
				// A quoted provision inside a modifying article is not a new
				// heading. A draft can itself open with a quoted first article.
				let candidate = line.replace(/ du (?:projet|decret|present decret)$/, "");
				if (stage === "opinion") {
					candidate = candidate.replace(/ propose du code civil\.?$/, "");
				}
				if (stage === "draft" && !current?.number) { candidate = candidate.replace(/^«\s*/, ""); }
				// Chamber and Council PDFs can extract a dotted book number with a space.
				candidate = candidate.replace(/^(art(?:icle)?\.? \d+) *(?:\. *| )(\d+)(?=\.|$)/, "$1.$2");
				const art = candidate.match(heading);
				if (stage === "amendment" && /^(?:amendement )?n[°or]\.?\s*\d+/.test(line)) { current = null; }
				if (art || !current || (!current.number && current.page !== page)) {
					current = {page, stage, draftComment, number: art && number(art[1]), join: art?.[2], end: art?.[3], lines: []};
					blocks.push(current);
				}
				current.lines.push(original.trim());
			}
		}
		return blocks;
	}

	// Consecutive word sequences tolerate punctuation, typography, PDF line
	// wraps and isolated edits. Common drafting formulas alone give no match.
	function similarity(text) {
		const terms = value => words(value).filter(w => w.length >= 3 && !/^(?:les|des|une|est|par|aux|dans|pour|sur|art|article|loi|code|alinea|suit|redige|meme|remplace|insere|complete|suivant|mots)$/.test(w));
		const source = terms(text);
		const pairs = new Set(), triples = new Set();
		for (let i = 1; i < source.length; i++) {
			pairs.add(source[i - 1] + " " + source[i]);
			if (i >= 2) { triples.add(source.slice(i - 2, i + 1).join(" ")); }
		}
		return paragraph => {
			const tokens = terms(paragraph);
			const seen = new Set();
			let score = 0;
			for (let i = 1; i < tokens.length; i++) {
				const pair = tokens[i - 1] + " " + tokens[i];
				if (!pairs.has(pair) || seen.has(pair)) { continue; }
				seen.add(pair);
				score += 1;
				if (i >= 2 && triples.has(tokens[i - 2] + " " + pair)) { score += 2; }
			}
			return score;
		};
	}

	function contains(block, target) {
		if (block.number === target || block.end === target) { return true; }
		return block.join && block.join !== "et" && /^\d+$/.test(target) &&
			+block.number < +target && +target < +block.end;
	}

	BJ.matchLegislation = function(source, documents) {
		const score = similarity(source.text);
		const original = number(source.number);
		const records = documents.map(doc => {
			const blocks = sections(doc);
			for (const b of blocks) {
				b.text = b.lines.join("\n");
				b.score = score(b.text);
			}
			return {doc, blocks};
		});
		// Learn numbering independently in the submitted text and the earlier
		// draft. The former governs commentary/reports, the latter the opinion.
		function anchor(blocks, stage) {
			return blocks.filter(b => b.stage === stage && b.number && !b.end &&
					b.score >= (b.number === original ? 4 : 9))
				.sort((a, b) => b.score - a.score || Number(b.number === original) - Number(a.number === original))[0];
		}
		for (const record of records) {
			record.bill = anchor(record.blocks, "bill");
			record.draft = anchor(record.blocks, "draft");
		}
		const main = records.find(r => r.bill && !r.doc.joined);
		// If there is positive evidence of introduction by amendment, do not
		// attach a different article that occupied the final number earlier.
		const late = !main && records.flatMap(r => r.blocks).filter(b =>
			b.stage === "amendment" && b.score >= 12 && /nouveau|ins[ée]rer (?:un |l.)?article/i.test(b.text))
			.sort((a, b) => b.score - a.score)[0];
		const submitted = main?.bill.number || late?.number || original;
		const draft = main?.draft?.number || submitted;
		const output = [];
		for (const {doc, blocks, bill, draft: earlier} of records) {
			// A phrase shared by two books (e.g. ratification in 1.8 and
			// 5.106) is weak evidence when the main proposal already matches.
			if (doc.joined && main && original.includes(".") && bill?.number.includes(".") &&
				bill.number.split(".")[0] !== original.split(".")[0]) { continue; }
			const current = bill?.number || submitted;
			const previous = earlier?.number || draft;
			const hits = new Map();
			const hasText = blocks.some(b => b.stage === "bill" && b.number);
			// Compare overviews with other overviews, not with the verbatim
			// bill that usually follows the commentary in the same PDF.
			const best = new Map();
			for (const b of blocks) {
				best.set(b.stage, Math.max(best.get(b.stage) || 0, b.score));
			}
			const trusted = (!doc.joined || bill || earlier) && (!source.wrapped || main || bill || earlier);
			const available = trusted && (!late || bill || earlier);
			for (const b of blocks) {
				const target = b.draftComment || ["draft", "opinion"].includes(b.stage) ? previous : current;
				const direct = b.score >= 9 && b.score >= best.get(b.stage) * 0.6;
				const matches = contains(b, target);
				let addressed;
				// A heading is evidence in a structured discussion, unlike an
				// inline citation. Require wording for unrelated joint bills,
				// annexes and amendments inserting a new provision.
				let accept = false;
				switch (b.stage) {
					case "bill": accept = bill ? b === bill : matches && available && !main && !source.wrapped; break;
					case "draft": accept = earlier ? b === earlier : matches && !!bill && !source.wrapped; break;
					case "comment": accept = matches && available && (bill || !hasText || !main && !source.wrapped); break;
					case "opinion": accept = matches && available; break;
					case "report": accept = matches && trusted; break;
					case "amendment": {
						// A direction can target a book article nested within the amending act.
						const instructions = normalize(b.text).split(/^justification\b/m, 1)[0]
							.replace(/(\d) *\. *(?=\d)/g, "$1.");
						addressed = (!b.number || target.includes(".")) &&
							Array.from(instructions.matchAll(amendmentAddress)).some(([, sub, direction, article]) =>
								article === target && (!b.number || direction || sub));
						accept = trusted && ((matches && !/\(nouveau\)/i.test(b.lines[0])) || addressed);
						// Another amendment may repeat a long formula or derogate
						// from this article. Respect its heading once the submitted
						// provision is known, except for nested book provisions.
						if (direct && (b === late || (b.score >= 18 &&
							(!main || !b.number || matches || target.includes("."))))) { accept = true; }
						break;
					}
					case "adopted": case "annex": accept = direct; break;
				}
				if (direct && !b.number && b.stage !== "amendment") { accept = true; }
				if (!accept) { continue; }
				const stage = !b.number && b.stage === "comment" ? "overview" : b.stage;
				const key = ["report", "amendment"].includes(stage) ? stage + b.page :
					stage + (b.draftComment ? "-draft" : "") + (b.number ? "-article" : "-general");
				const rank = (matches ? 2 : 0) + b.score;
				if (hits.has(key) && hits.get(key).rank >= rank) { continue; }
				const range = b.end ? (b.join === "et" ? " et " : "–") + b.end : "";
				const title = b.draftComment ? "Commentaire de l’avant-projet" :
					stage === "bill" && doc.label.includes("Proposition") ? "Proposition" : stages[stage];
				const caption = title + (b.number ? " · art. " + (addressed ? target : b.number + range) : "");
				// Text fragments cannot span HTML block boundaries.
				const snippet = b.lines.find(line => line.length > 24) || b.lines[0];
				const fragment = doc.html ? ":~:text=" + encodeURIComponent(snippet.slice(0, 110)).replace(/-/g, "%2D")
					: "page=" + b.page;
				hits.set(key, {rank, page: b.page, label: caption + (doc.html ? "" : " · p. " + b.page), url: doc.url + "#" + fragment});
			}
			if (hits.size) {
				const passages = Array.from(hits.values()).sort((a, b) => a.page - b.page).map(({label, url}) => ({label, url}));
				output.push({label: doc.label, url: doc.url, passages});
			}
		}
		return output;
	};
})();
