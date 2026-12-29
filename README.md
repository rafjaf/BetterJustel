# Better Justel

Better Justel helps you read and annotate Belgian legislation on the [French-language Justel website](https://www.ejustice.just.fgov.be/cgi_loi/rech.pl?language=fr). Jump to an article, check an earlier version, or pick up where you left off with saved bookmarks and notes.

[Install for Chrome](https://chrome.google.com/webstore/detail/better-justel/jjknlnihcjeefjgdacaanbiedamibimp) · [Install for Firefox](https://addons.mozilla.org/fr/firefox/addon/better-justel/)

**Firefox setup** — On your first visit to Justel, look for a blue dot on the extension icon. Right-click the icon and allow Better Justel to always run on `www.ejustice.just.fgov.be`.

![Judicial Code with Article 23 selected in the table of contents, two highlighted passages and starred articles](doc/reading.png)

## Features

[Search](#search-by-title) · [Navigation](#navigate-an-act) · [Bookmarks and notes](#bookmark-and-annotate) · [Article history](#check-an-earlier-version) · [Legislative history](#trace-legislative-history) · [Offline reading](#read-offline)

### Search by title

Choose **Loi**, **AR** or **Traité** to narrow the search to statutes, royal decrees or treaties. Better Justel searches titles by default. Choose **Tout** to search the full text. The promulgation date comes before the publication date, and results open in new tabs.

![Justel search form with Loi and Titre selected for the words “réformes institutionnelles”](doc/search.png)

### Navigate an act

Open the [special law of 8 August 1980](https://www.ejustice.just.fgov.be/eli/loi/1980/08/08/1980080801/justel) and use **Jump** to go to Article 6. The table of contents opens the relevant section, and the text pane indents each level of the list. You can also enter numbers such as `6ter` or `XV.125/5`.

![Article 6 selected under Titre II, with Roman numerals and numbered provisions indented at different levels](doc/structured-text.png)

- **Resize the panes** by dragging a divider. The top pane shows publication details and links to the Dutch text, the original Justel page and the consolidated PDF. Use the disk icon to download an automatically named PDF or **Copy ELI** to share the act’s address.
- **Collapse** or **Expand** the table of contents. Select a heading to read its first article. Turn on **Autoscroll** to follow the text as you scroll. It starts off and remembers your preference across acts and browser restarts. Scrolling the table of contents alone leaves your reading position unchanged.
- **Previous** and **Next** retrace up to 30 stops per act, including jumps, bookmark visits and table of contents selections. Hover to see the destination. Scrolling and expanding folders leave this history unchanged. Reopening an act restores the history without moving the text.
- **Copy a passage** as plain or formatted text. The paragraph numbers added in the margin (`Al.`) stay out of the copy.

### Bookmark and annotate

Click the star beside an article to bookmark it. The toolbar star switches between the table of contents and your bookmarks. Select a bookmark to return to the article or click its filled star to remove it. Each list keeps its own scroll position.

Select text to highlight it in yellow, green, blue or red, or underline it in violet. Click the passage again to add a note, change the colour or remove the highlight with the white circle. Click elsewhere in the text to close the editor. Annotated passages appear in italics.

![Bookmarks for Articles 23, 24 and 28 alongside a sample note on Article 23 and the colour palette](doc/bookmarks-and-notes.png)

### Check an earlier version

Hover over or focus a modified or repealed article and click the clock beside the star. Move the slider to read an earlier version in grey. Each tick represents a version. Hover to preview its date or click **Archived version** to open the source in a new tab.

In [Part I of the Judicial Code](https://www.ejustice.just.fgov.be/eli/loi/1967/10/10/1967101052/justel), the middle tick shows the wording of Article 23 that took effect on 1 November 2015. Compare it with the [current text above](#better-justel).

![Article 23 with the version slider at 2 of 3, the date 01/11/2015 and the archived wording in grey](doc/article-history.png)

Click the clock again to return to the latest text. You can copy archived wording. Highlights, notes and case law appear only on the latest version.

<details>
<summary>How Better Justel retrieves article history</summary>

Better Justel starts downloading archives when you click the clock. It uses the latest archive’s modification sheet to identify relevant snapshots, including changes before a repeal. For inserted articles it also checks insertion references to find the snapshot before the article existed.

Downloaded snapshots are shared across articles and work offline. When an act changes, Better Justel refreshes the index and reuses snapshots it already has.

</details>

### Trace legislative history

Expand **Legislative history** below an article of a *loi*, *décret* or *ordonnance* to find the parliamentary documents that led to its wording. The panel sits above any case law. The first time you open it, Better Justel shows which documents and pages it is checking. Click anywhere along the vertical line on the left to fold the panel.

Try Article 5.13 of [Book 5 of the Civil Code](https://www.ejustice.just.fgov.be/eli/loi/2022/04/28/2022A32058/justel). Under **55K1806001 · Proposition**, select **p. 22** to read the commentary or **p. 300** to see the proposed wording. The two **Rapport** entries lead to committee reports shared with Book 1.

![Legislative history for Article 5.13 showing the proposal, Council of State opinion, amendments and two committee reports with page links](doc/legislative-history.png)

Select a document title to open the full document or the parliamentary dossier to see the complete record. The article number in each row is the number used in that draft. It may differ from the final number. Matches are estimates, so check the linked passages in context. Hover over the info icon for a reminder.

An unmodified article goes straight to the dossier and documents. For an amended article, the original act and each **Modification** appear in chronological order. A provision inserted later starts with the act that inserted it. When Justel adds a modification, the extension reuses saved searches and looks up the new source.

If a document is unavailable, the panel keeps the matches it found. Select **Retry** to check incomplete sources again. For Senate documents, a **Wayback Machine** link opens an archived copy and **Senate PDF** opens the official file.

<details>
<summary>How Better Justel finds and saves parliamentary passages</summary>

Better Justel follows the Council of State’s refLex references, including the same-date modifying law under **Analyse** for separately codified texts. It looks up Justel’s amending article and compares sequences of words with the provisions in each draft. It uses the draft numbers to locate commentary, Council of State opinions, committee reports and amendments. This can find a provision under different numbers in a joint proposal, an *avant-projet* and a *projet*. Matching runs locally without an AI service.

The extension needs access to the official sites for these requests. Some legacy refLex and regional archive links use unencrypted HTTP. The browser stores results and links in the current site's `localStorage`, so scripts on that site can also access them. Online Justel and the extension's offline page have separate caches. Clearing the act invalidates both. The extension shares downloads between articles while the page is open.

If the Belgian Senate blocks access to a dossier or PDF, Better Justel sends that public Senate URL to the Internet Archive (`archive.org` and `web.archive.org`) to look for a saved copy. The Senate assigns PDF identifiers independently of document numbers. The extension reads them from the dossier table and includes a backup list for dossier 3-27. Missing captures and service outages can prevent automatic searches. The panel retains available links for manual checking.

</details>

### Read offline

Better Justel automatically stores acts you open. Click the extension icon to filter saved acts by title or search Justel. When you are offline, visiting a saved act’s ELI address opens the local copy. You can still edit highlights and notes.

![Better Justel popup listing two stored acts, the immediate loading setting and highlight backup options](doc/stored-acts.png)

- **Act restored** in blue identifies a saved copy. **Act loaded from Justel** in red identifies a fresh download.
- **Load stored acts immediately** opens the local copy at an extension URL and checks Justel for updates once a day in the background. A newer version triggers a reload. Use **Copy ELI** for the original address.
- **Clear storage** in the top pane or the trash icon in the popup removes the act and its downloaded archives. Your highlights are preserved.
- **Export all highlights** saves a JSON backup. Use **Import highlights** to restore it. Optional daily Dropbox backups use only the app’s folder.

## Terms and conditions

The use of this browser extension is governed by the [GNU General Public License](LICENSE). This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.

Additionnally, the use of this browser extension is governed by Belgian law and any dispute pertaining to the validity, interpretation, performance or extinction of the license agreement, as well as more generally any dispute in connection with this browser extension, will be exclusively submitted to the courts having their seat in Nivelles (Belgium).

## Known bugs and limitations

- If the **Loi**, **AR** and **Traité** shortcuts are missing on the search page, reload the page.
- Better Justel enhances consolidated Justel acts. Moniteur publication pages (`/eli/.../moniteur`) retain their original layout and are not stored as consolidated acts.

- For the time being, the extension only works with the French version of Justel, to the exclusion of the Dutch version.
- The HTML of some acts available on Justel is faulty and cannot therefore be displayed correctly.
- Legislative history is a search aid. Verify the passages before relying on them. Support covers the Chamber and Senate, the Walloon Parliament, the Parliament of the French Community and the Brussels regional Parliament. Other assemblies, missing references, scans without text, large rewrites, unusual numbering and older dossiers can yield incomplete or incorrect matches. Searches consider up to 12 refLex dossier entries and 48 preliminary documents per source, with a 32 MiB limit per download.
- Article history is limited to snapshots available in Justel and listed in its archive modification sheet. Separate commencement dates within one amendment do not necessarily have separate snapshots. The first version uses the act's general commencement date unless the article has its own amendment reference; unavailable dates are shown as "Date unknown".
- This extension is still under development, has been vibe-coded with the help of AI and may therefore contain bugs or errors. Do not rely on it, especially for professionnal use, and always double-check the content of an act in official sources.
- Do not hesitate to report any problem or suggested improvement, and/or to contribute to the source code.

## Credits

This extension was written by Rafaël Jafferali. 

This extension was inspired by the very thorough userscript written by Naja Melan <https://userscripts-mirror.org/scripts/show/11725>.

It makes use of the following open source libraries :

- dom-anchor-text-position 5.0.0 &lt;https://www.npmjs.com/package/dom-anchor-text-position&gt; and dom-anchor-text-quote 4.0.2 &lt;https://www.npmjs.com/package/dom-anchor-text-quote&gt;, packaged by judell &lt;https://github.com/judell/TextQuoteAndPosition&gt;
- download.js 4.2 &lt;https://github.com/rndme/download&gt;
- Dropbox SDK &lt;https://github.com/dropbox/dropbox-sdk-js&gt;
- jquery 3.6.1 &lt;https://jquery.com/&gt;
- jquery UI 1.21.1 &lt;https://jqueryui.com/&gt;
- jquery resizable plugin 0.35 &lt;https://github.com/RickStrahl/jquery-resizable&gt;
- jsTree 3.3.12 &lt;https://www.jstree.com/&gt;
- [PDF.js 6.2.108](https://github.com/mozilla/pdf.js) (Apache 2.0), bundled from the legacy build of `pdfjs-dist`. The two modules import a local ReadableStream for Firefox content scripts.
- [web-streams-polyfill 3.3.3](https://github.com/MattiasBuelens/web-streams-polyfill) (MIT)

## Release history
- Version 0.1.2022.1116 : first version published online.
- Version 0.1.2022.1204 : added auto-numbering of subparagraphs (alinéas).
- Version 0.1.2023.0506 : added autofocus to search input box in popup window
- Version 0.1.2023.0507 : clear button in popup window also deletes highlights; confirmation added before clearing; change toggle Dropbox to enable/disable Dropbox; added overflow to annotations
- Version 0.1.2023.0513 : added compatibility to Firefox
- Version 0.1.2023.0514 : visibility of subparagraphs (alinéas) numbering only visible when hovering with the mouse over the relevant article; display in the toc the number of last article even though it is not properly encoded in the HTML
- Version 0.1.2023.0530 : improves indent of articles (includes numbering starting with I., II., etc.)
- Version 0.1.2023.0601 : improves indent of articles (includes numbering starting with i., ii., etc.)
- Version 0.1.2023.0722 : for some (as yet) unidentified reason, in the Code of Economic Law, some highlights were sometimes saved under an inexistent article, resulting in a bug when trying to restore the highlights for such statute. A work-around has now been found.
- Version 0.1.2023.0909 : URLs inserted in an annotation will be converted to hyperlinks when the annotation is reopened
- Version 0.1.2023.0910 : daily backup of highlights is confirmed in a status message at the bottom of the page
- Version 0.1.2023.0916 : correction of bugs (stylesheet applicable in offline mode)
- Version 0.1.2023.0917 : improved status message when Dropbox backup done
- Version 0.1.2023.1111 : added an ability to bookmark articles and to display a bookmark bar (just click on the star appearing next to each article when hovering the mouse on the article text). The bookmark bar is draggable and can be minimised.
- Version 0.1.2023.1113 : correction of a bug (incompatibility between jquery UI and jquery resizable)
- Version 0.1.2023.1116 : improvement of CSS (position of bookmark star)
- Versoin 0.1.2023.1118 : adds a possibility to remove a bookmark directly from the bookmark bar by clicking on the star next to the bookmark
- Version 0.1.2023.1209 : solves a bug which prevented saving highlights or bookmars pertaining to an article which was not displayed in the TOC because it was collapsed
- Version 0.2.2024.0519 : update to the new version of Justel and multiple improvements and correction of bugs
- Version 0.2.2025.0525 :
	- improved parsing of headings (notably for the Code of Economic Law) : avoid recognising as heading something which looks like a heading (e.g. starting with "partie") but not followed by an ordinal or roman numeral
	- disables extension on page listing acts (generally royal decrees) adopted in execution of an article
- Version 0.3.2026.0214 :
	- fixed parsing of acts containing certain malformed HTML elements (e.g. `<AR>` tags) that caused content to be cut off (e.g. Code de la route)
	- some article titles in upper cases (e.g. "CHAMP D'APPLICATION." for Art. 1) are now shown in the TOC
	- fixed a bug causing articles to be incorrectly displayed as headings (wrong styling) due to an erroneous two-titles-in-one-heading detection when text from abrogated italic sections was parsed
	- improved indentation algorithm: i), v) and x) are no longer incorrectly treated as roman numerals when they are actually letters in alphabetical lists (e.g. law of 18 December 2017, art. 4, 23°)
	- added a button to display the Dutch version of the text in the info pane
	- the extension is now disabled on the Dutch version of Justel (to avoid interfering with it)
	- fixed highlights and bookmarks not working in offline mode (missing jQuery UI dependency in offline page)
	- clicking a bookmark now also expands and scrolls to the relevant article in the TOC
	- fixed intermittent error with bookmark bar draggable functionality
	- extended indentation support for double-letter list items (e.g. aa), bb)) to be indented at the same level as single-letter items (e.g. z))
	- fixed some offline layout differences: added global box-sizing, system font family, and viewport meta tag to match online rendering
	- file system dialog box to import highlights
	- content.js split in several smaller files for better readability
- Version 0.3.2026.0215 : fixing issue https://github.com/rafjaf/BetterJustel/issues/3
- Version 0.4 : implementation of case law abstracts under each article, downloaded from [Juportal Crawaler database](https://github.com/rafjaf/juportal_crawler/tree/main/data)
- Version 0.4.1 : fixed cached/restored acts getting stuck on "Loading ..." in the table of contents when Justel's Content Security Policy blocks jsTree's Blob worker
- Version 0.4.2 :
	- fixed coloured background of articles in the TOC lost when collapsing then expanding the TOC again
	- fixed popup commands not working (Export higlights and Enable Dropbox sync)
	- prettified export highlights
	- highlight annotation popups can now be resized and file:/// URLs are automatically transformed into links
	- implemented Firefox Developer Hub recommendations
- Version 0.5 :
	- optional faster loading of already stored acts (needs to be enable in the settings in the popup window). As a drawback, the browser will be redirected to the Chrome extension page, not the original Justel page (whose URL can be retrieved by clicking on "Copy ELI"). You will need to confirm the grant of webNavigation permission, i.e. access to the browser navigation history (required to interrupt the loading of the page on Justel web server, which is often much slower)
	- improved layout for the information pane at the top of the page
	- improved search on Justel directly from the popup window
	- fixed Art.XV.125/5 ff. CDE being mischaracterized as headings
	- fixed vertical alignement of the bookmark star with the first line of the article
- Version 0.5.1 :
	- implemented new roll number system for the Court of cassation (e.g. 26/CAS/0264 instead of C.26.00264.F). Thanks to [Céline Joisten](https://www.linkedin.com/posts/c%C3%A9line-joisten-32489314a_aviez-vous-remarqu%C3%A9-depuis-le-share-7500121372870832128-Z7f4/) for the useful explanation.
	- fixed characters encoding when a search request is passed from popup window to Justel website
- Version 0.5.2 :
	- fixed links to modifying laws when page was saved offline
	- annotation links are displayed in blue and underlined
	- apostrophes immediately following a letter are converted to typographic apostrophes when copying text, while preserving rich text formatting
	- Collapse, Expand and Jump remain visible when scrolling the table of contents, while the act loading status scrolls with its contents
	- added an Article field with a clear button and a Jump button to move both the table of contents and the text to an article, including when its section is collapsed
	- article title detection checks the pattern across the act to avoid mistaking an isolated paragraph without a final full stop for a title (e.g. Art. 1494 of the Judicial Code), including in already saved pages
	- the Better Justel badge links to the project's GitHub page
- Version 0.6.0 :
	- added article history with a backwards clock, animated margin expansion, entry-into-force dates and a discrete version slider with hover previews
	- downloads only the relevant article archives after consulting the archive modification sheet, including the earlier history of repealed articles
	- caches full archive pages locally for reuse across articles and offline viewing, while refreshing the index when the act changes
	- formats archived articles with the same parser as the latest text, displays them in grey, and preserves current-text highlights and annotations when switching versions
	- supports both numbered amendment footnotes and older inline references with day-first or ISO dates
	- clearing an act from either the information pane or the popup also removes its archives and invalidates pending downloads
	- refined history controls with sticky positioning within the article, a centred date, bookmark tooltips, visible slider ticks and archive links
	- increased the spacing between archived paragraph labels and the vertical border, and narrowed the Article jump field
	- fixed history for inserted articles omitted from the modification sheet, including Art. 6ter of the special law of 8 August 1980
- Version 0.6.1 :
	- moved the act loading status to a caption immediately left of the Better Justel badge in the information pane, retaining blue for restored acts and red for loaded acts
	- replaced the toolbar Article field with a styled HTML Jump dialog
	- added optional autoscrolling of the table of contents when scrolling the text, remembered as a global setting
	- replaced Collapse, Expand, Autoscroll and Jump labels with icons and tooltips, with a distinct colour for enabled autoscroll
	- prevented TOC updates from resetting the text position during trackpad scrolling with autoscroll enabled
- Version 0.6.2 :
	- replaced the floating bookmark dropdown with a star toggle in the TOC toolbar and a bookmark list in the left pane
	- kept bookmark navigation and removal, with an empty state and separate scroll positions for the TOC and bookmarks
	- removed the reserved space for bookmarks from the information pane
	- aligned the act loading status and Better Justel badge with the act title, wrapping on narrow screens
	- added the same divider and paragraph-label spacing to the latest text when article history is open
	- excluded generated Al. paragraph labels from plain-text and formatted clipboard copies
	- left Moniteur publication pages in their original layout instead of waiting indefinitely for consolidated-act fields
	- added Previous and Next toolbar buttons with a saved navigation history of at most 30 entries per text
	- record origins and destinations for Jump, bookmarks and explicit TOC selections, including the first article when selecting a folder; exclude autoscroll and folder expansion
	- restore the navigation history and cursor on reopening without moving the reading position, skip unavailable articles, and preserve existing forward entries when adding a new navigation
- Version 0.7.0
	- added expandable Legislative history above case law, with chronological sources for original, inserted and amended provisions
	- added local draft comparison, parliamentary dossier and passage links, progress, retry and cached results
- Version 0.7.1
	- made the vertical line beside Legislative history clickable to fold or reopen the panel
	- simplified legislative history headings and passage links and moved the matching note to an info tooltip
	- retained previous searches when a new modifying law appears
	- distinguished Civil Code books enacted on the same date, followed shared reports and improved article matching in opinions and amendments
	- added Wayback Machine fallback for Senate dossiers and PDFs
