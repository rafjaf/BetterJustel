(() => {
    'use strict';

    let pdfLibrary;

    function loadPDFLibrary() {
        if (!pdfLibrary) {
            const runtime = globalThis.browser?.runtime || globalThis.chrome?.runtime;
            const path = runtime.getURL('scripts/lib/pdfjs/');
            // Preload the handler so PDF.js uses its local message channel in the
            // isolated world. A Worker started there would inherit the page's origin.
            pdfLibrary = Promise.all([
                import(path + 'pdf.min.mjs'),
                import(path + 'pdf.worker.min.mjs')
            ]).then(([library]) => library).catch(error => {
                pdfLibrary = null;
                throw error;
            });
        }
        return pdfLibrary;
    }

    function getRows(items, viewport) {
        const runs = [];
        for (const item of items) {
            if (!item.str?.trim()) continue;
            const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
            const height = Math.abs(item.height) || Math.hypot(item.transform[2], item.transform[3]);
            runs.push({ x, y, height, end: x + Math.abs(item.width), text: item.str });
        }
        runs.sort((a, b) => a.y - b.y || a.x - b.x);

        const rows = [];
        for (const run of runs) {
            const row = rows.at(-1);
            const tolerance = row ? Math.max(1, Math.min(3, Math.max(row.height, run.height) * 0.25)) : 0;
            if (!row || run.y - row.y > tolerance) {
                rows.push({ y: run.y, height: run.height, runs: [run] });
            } else {
                row.height = Math.max(row.height, run.height);
                row.runs.push(run);
            }
        }
        for (const row of rows) {
            row.runs.sort((a, b) => a.x - b.x);
        }
        return rows;
    }

    function mergeRuns(runs) {
        let text = '';
        let previous;
        for (const run of runs) {
            if (previous && run.x - previous.end > Math.max(0.75, Math.min(run.height, previous.height) * 0.19)) {
                text += ' ';
            }
            text += run.text;
            previous = run;
        }
        return text.replace(/\s+/gu, ' ').trim();
    }

    function runsOnEitherSide(row, gutter) {
        const left = [];
        const right = [];
        for (const run of row.runs) {
            if (run.end <= gutter) left.push(run);
            else if (run.x >= gutter) right.push(run);
            else return null;
        }
        if (left.length && right.length && right[0].x - left.at(-1).end < Math.max(8, row.height * 0.8)) {
            return null;
        }
        return { left, right };
    }

    function hasBodyText(runs) {
        return /\p{L}{2}/u.test(mergeRuns(runs));
    }

    function findGutter(rows, width) {
        let bestGutter;
        let bestScore = 0;

        // Chamber publications use a narrow, nearly central gutter. Keep the page in
        // normal line order unless many independent text rows support that split.
        for (let offset = -8; offset <= 8; offset += 1) {
            const gutter = width * (0.5 + offset * 0.01);
            let leftCount = 0;
            let rightCount = 0;
            let pairedCount = 0;
            let crossingCount = 0;
            let firstLeft = Infinity;
            let firstRight = Infinity;
            let lastLeft = -Infinity;
            let lastRight = -Infinity;

            for (const row of rows) {
                const sides = runsOnEitherSide(row, gutter);
                if (!sides) {
                    crossingCount += 1;
                    continue;
                }
                const leftText = hasBodyText(sides.left);
                const rightText = hasBodyText(sides.right);
                if (leftText) {
                    leftCount += 1;
                    firstLeft = Math.min(firstLeft, row.y);
                    lastLeft = row.y;
                }
                if (rightText) {
                    rightCount += 1;
                    firstRight = Math.min(firstRight, row.y);
                    lastRight = row.y;
                }
                if (leftText && rightText) pairedCount += 1;
            }

            const smallerColumn = Math.min(leftCount, rightCount);
            const sharedHeight = Math.min(lastLeft, lastRight) - Math.max(firstLeft, firstRight);
            if (smallerColumn < 3 || sharedHeight < 16 || crossingCount > smallerColumn) continue;
            const score = pairedCount * 3 + smallerColumn - crossingCount * 2 - Math.abs(offset) * 0.05;
            if (score > bestScore) {
                bestGutter = gutter;
                bestScore = score;
            }
        }
        return bestGutter;
    }

    function formatPage(items, viewport) {
        const rows = getRows(items, viewport);
        const gutter = findGutter(rows, viewport.width);
        if (gutter === undefined) {
            return rows.map(row => mergeRuns(row.runs)).join('\n');
        }

        const blocks = [];
        let left = [];
        let right = [];
        let previousRow;
        const flushColumns = () => {
            if (left.length) blocks.push(left.join('\n'));
            if (right.length) blocks.push(right.join('\n'));
            left = [];
            right = [];
        };

        for (const row of rows) {
            const sides = runsOnEitherSide(row, gutter);
            if (previousRow && row.y - previousRow.y > Math.max(58, previousRow.height * 4, row.height * 4)) {
                flushColumns();
            }
            if (sides) {
                if (sides.left.length) left.push(mergeRuns(sides.left));
                if (sides.right.length) right.push(mergeRuns(sides.right));
            } else {
                flushColumns();
                blocks.push(mergeRuns(row.runs));
            }
            previousRow = row;
        }
        flushColumns();
        return blocks.join('\n\n');
    }

    async function extract(bytes, onProgress) {
        // Firefox can pass a typed array from a different content-script realm.
        if (!ArrayBuffer.isView(bytes) || Object.prototype.toString.call(bytes) !== '[object Uint8Array]' || !bytes.length) {
            throw new TypeError('Expected PDF bytes');
        }
        const { getDocument, VerbosityLevel } = await loadPDFLibrary();
        // PDF.js owns and may transfer this copy. The caller can still store its bytes.
        const loadingTask = getDocument({
            data: new Uint8Array(bytes),
            disableFontFace: true,
            useSystemFonts: false,
            useWasm: false,
            useWorkerFetch: false,
            enableXfa: false,
            verbosity: VerbosityLevel.ERRORS
        });
        try {
            const document = await loadingTask.promise;
            const pages = [];
            for (let number = 1; number <= document.numPages; number += 1) {
                const page = await document.getPage(number);
                const { items } = await page.getTextContent();
                pages.push(formatPage(items, page.getViewport({ scale: 1 })));
                page.cleanup();
                onProgress?.(number, document.numPages);
                if (number < document.numPages && globalThis.document?.visibilityState === 'visible') {
                    // Give the browser a chance to paint progress between pages.
                    await new Promise(resolve => setTimeout(resolve, 0));
                }
            }
            return pages;
        } finally {
            await loadingTask.destroy();
        }
    }

    globalThis.BetterJustelPDF = { extract };
})();
