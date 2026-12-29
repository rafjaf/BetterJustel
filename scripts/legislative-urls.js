// Shared by the background fetch handler and the content script. Never turn
// arbitrary links from a dossier (or the page's localStorage) into requests.
globalThis.BJ = globalThis.BJ || {};
// Wayback may change the capture date, protocol or www prefix on replay.
// Only allow raw captures of Senate dossier tables and individual PDFs.
BJ.senateRecord = function(url) {
	if (!/^https?:$/.test(url.protocol) || !/^(?:www\.)?senate\.be$/.test(url.hostname)
		|| url.port || url.username || url.password) { return; }
	const params = url.searchParams;
	if (url.pathname === "/www/webdriver" && /^\d+$/.test(params.get("MIvalObj"))) {
		return "pdf:" + params.get("MIvalObj");
	}
	if (url.pathname === "/www/" && params.get("MIval") === "dossier" &&
		/^\d+$/.test(params.get("LEG")) && /^\d+$/.test(params.get("NR"))) {
		return "dossier:" + params.get("LEG") + "-" + params.get("NR");
	}
};

BJ.archivedSenateURL = function(raw) {
	const replay = raw?.match(/^https:\/\/web\.archive\.org\/web\/\d{14}id_\/(https?:\/\/(?:www\.)?senate\.be\/www\/(?:webdriver)?\?.+)$/);
	if (!replay) { return; }
	const original = new URL(replay[1]);
	if (!BJ.senateRecord(original)) { return; }
	original.hostname = "www.senate.be";
	original.protocol = "https:";
	return original;
};

BJ.legislativeURL = function(raw, base) {
	if (typeof raw !== "string" || !raw.trim()) { return null; }
	let url;
	try { url = new URL(raw, base); } catch (_) { return null; }
	if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password) { return null; }
	if (url.hostname === "archive.org") {
		if (url.protocol !== "https:" || url.pathname !== "/wayback/available" || url.searchParams.size !== 1) { return null; }
		try { return BJ.senateRecord(new URL(url.searchParams.get("url"))) ? url.href : null; }
		catch (_) { return null; }
	}
	if (url.hostname === "web.archive.org") {
		return BJ.archivedSenateURL(url.href) ? url.href : null;
	}
	if (url.hostname === "www.senat.be") { url.hostname = "www.senate.be"; }
	if (url.hostname === "www.parlement-wallon.be") { url.hostname = "www.parlement-wallonie.be"; }
	const paths = {
		"www.ejustice.just.fgov.be": /^\/(?:eli\/|cgi_loi\/article\.pl$)/,
		"reflex.raadvst-consetat.be": /^\/reflex\/$/,
		"www.dekamer.be": /^\/(?:kvvcr\/showpage\.cfm$|site\/wwwcfm\/flwb\/flwbn\.cfm$|FLWB\/PDF\/.*\.pdf$)/i,
		"www.lachambre.be": /^\/(?:kvvcr\/showpage\.cfm$|site\/wwwcfm\/flwb\/flwbn\.cfm$|FLWB\/PDF\/.*\.pdf$)/i,
		"www.senate.be": /^\/www\/(?:webdriver)?$/,
		"www.pfwb.be": /^\/(?:voir|documents-parlementaires\/document-[\w-]+)$/,
		"archive.pfwb.be": /^\/[a-f0-9]+$/i,
		"www.parlement-wallonie.be": /^\/pwpages$/,
		"nautilus.parlement-wallon.be": /^\/Archives\/.*\.pdf$/i,
		"www.weblex.irisnet.be": /^\/reflex\.php$/,
		"www.parlement.brussels": /^\/weblex-doc-det\/?$/,
		"weblex.brussels": /^\/data\/[^/]+\/doc\/.*\.pdf$/i
	};
	if (!Object.hasOwn(paths, url.hostname) || !paths[url.hostname].test(url.pathname)) { return null; }
	// These legacy servers only publish the linked resources over HTTP.
	if (!["reflex.raadvst-consetat.be", "www.weblex.irisnet.be", "nautilus.parlement-wallon.be",
		"weblex.brussels"].includes(url.hostname)) { url.protocol = "https:"; }
	return url.href;
};
