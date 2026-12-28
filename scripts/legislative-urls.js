// Shared by the background fetch handler and the content script. Never turn
// arbitrary links from a dossier (or the page's localStorage) into requests.
globalThis.BJ = globalThis.BJ || {};
BJ.legislativeURL = function(raw, base) {
	if (typeof raw !== "string" || !raw.trim()) { return null; }
	let url;
	try { url = new URL(raw, base); } catch (_) { return null; }
	if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password) { return null; }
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
