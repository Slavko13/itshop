import { chromium } from '@playwright/test';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import nodePath from 'node:path';

function parseArgs(argv) {
	const result = { comments: [], findings: [], changedFiles: [] };
	for (let index = 0; index < argv.length; index += 1) {
		const key = argv[index];
		const value = argv[index + 1];
		if (!key.startsWith('--') || value === undefined) continue;
		index += 1;
		if (key === '--comment') result.comments.push(value);
		else if (key === '--finding') result.findings.push(value);
		else if (key === '--changed-file') result.changedFiles.push(value);
		else result[key.slice(2)] = value;
	}
	return result;
}

function dataUrl(buffer) {
	return `data:image/png;base64,${buffer.toString('base64')}`;
}

const args = parseArgs(process.argv.slice(2));
for (const required of ['paper', 'actual', 'output', 'paper-id', 'url']) {
	if (!args[required]) throw new Error(`Missing --${required}`);
}

const output = nodePath.resolve(args.output);
await mkdir(output, { recursive: true });
const resultPath = nodePath.join(output, 'result.json');
let previous = {};
try {
	previous = JSON.parse(await readFile(resultPath, 'utf8'));
} catch {
	previous = {};
}
const paperOutput = nodePath.join(output, 'paper.png');
const actualOutput = nodePath.join(output, 'actual.png');
if (nodePath.resolve(args.paper) !== paperOutput) await copyFile(args.paper, paperOutput);
if (nodePath.resolve(args.actual) !== actualOutput) await copyFile(args.actual, actualOutput);

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const comparison = await page.evaluate(async ({ paperUrl, actualUrl }) => {
	const load = (url) => new Promise((resolve, reject) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = reject;
		image.src = url;
	});
	const [paper, actual] = await Promise.all([load(paperUrl), load(actualUrl)]);
	const width = Math.max(paper.width, actual.width);
	const height = Math.max(paper.height, actual.height);
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d', { willReadFrequently: true });
	const drawCanvas = (image) => {
		context.globalAlpha = 1;
		context.fillStyle = '#fff';
		context.fillRect(0, 0, width, height);
		context.drawImage(image, 0, 0);
		return context.getImageData(0, 0, width, height);
	};
	const paperPixels = drawCanvas(paper);
	const actualPixels = drawCanvas(actual);
	const overlayPixels = context.createImageData(width, height);
	const diff = context.createImageData(width, height);
	let absolute = 0;
	let different = 0;
	const threshold = 9;
	for (let i = 0; i < diff.data.length; i += 4) {
		const red = Math.abs(paperPixels.data[i] - actualPixels.data[i]);
		const green = Math.abs(paperPixels.data[i + 1] - actualPixels.data[i + 1]);
		const blue = Math.abs(paperPixels.data[i + 2] - actualPixels.data[i + 2]);
		absolute += red + green + blue;
		if ((red + green + blue) / 3 > threshold) different += 1;
		overlayPixels.data[i] = (paperPixels.data[i] + actualPixels.data[i]) / 2;
		overlayPixels.data[i + 1] = (paperPixels.data[i + 1] + actualPixels.data[i + 1]) / 2;
		overlayPixels.data[i + 2] = (paperPixels.data[i + 2] + actualPixels.data[i + 2]) / 2;
		overlayPixels.data[i + 3] = 255;
		diff.data[i] = Math.min(255, red * 3);
		diff.data[i + 1] = Math.min(255, green * 3);
		diff.data[i + 2] = Math.min(255, blue * 3);
		diff.data[i + 3] = 255;
	}
	context.putImageData(overlayPixels, 0, 0);
	const overlay = canvas.toDataURL('image/png');
	context.putImageData(diff, 0, 0);
	return {
		paperSize: [paper.width, paper.height],
		actualSize: [actual.width, actual.height],
		comparisonCanvas: [width, height],
		overlay,
		diff: canvas.toDataURL('image/png'),
		metrics: {
			meanAbsoluteError: Number((absolute / (width * height * 3)).toFixed(4)),
			pixelsDifferentOverThreshold: different,
			differentPercentOverThreshold: Number((different * 100 / (width * height)).toFixed(4)),
			threshold,
		},
	};
}, {
	paperUrl: dataUrl(await readFile(args.paper)),
	actualUrl: dataUrl(await readFile(args.actual)),
});
await browser.close();

const decode = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
await writeFile(nodePath.join(output, 'overlay.png'), decode(comparison.overlay));
await writeFile(nodePath.join(output, 'diff.png'), decode(comparison.diff));
delete comparison.overlay;
delete comparison.diff;
await writeFile(resultPath, `${JSON.stringify({
	paperId: args['paper-id'],
	url: args.url,
	state: args.state || previous.state || 'base',
	...(args.review ? { review: args.review } : previous.review ? { review: previous.review } : {}),
	...comparison,
	comments: args.comments.length ? args.comments : (previous.comments || []),
	findings: args.findings.length ? args.findings : (previous.findings || []),
	changedFiles: args.changedFiles.length ? args.changedFiles : (previous.changedFiles || []),
}, null, 2)}\n`);
