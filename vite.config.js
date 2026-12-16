import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { defineConfig } from 'vitest/config';
import { mdsvex } from 'mdsvex';
import { migrate } from '@mdsvex/migrate';
import { createHighlighter } from 'shiki';
import {
	transformerNotationDiff,
	transformerMetaHighlight,
	transformerNotationHighlight
} from '@shikijs/transformers';
import Icons from 'unplugin-icons/vite';
import fs from 'node:fs';

// Posts are written in standard markdown, but mdsvex 1.0 has its own dialect
// (*text* is bold, not italic), so they're converted on the way in. This also
// means prettier and other markdown tools keep working on them.
function standardMarkdown() {
	return {
		name: 'standard-markdown',
		enforce: 'pre',
		transform: {
			order: 'pre', // same as mdsvex's, so plugin order decides and this goes first
			filter: { id: /\.md$/ },
			handler: (code) => ({ code: migrate(code, { smartypants: true }), map: null })
		}
	};
}

const theme = 'catppuccin-mocha';
const highlighter = await createHighlighter({
	themes: [theme],
	langs: ['js', 'svelte', 'html', 'css', 'json']
});

// mdsvex needs a synchronous highlighter, so languages have to be listed above
function highlight(code, { lang, meta, inline }) {
	if (inline) return null;
	return highlighter.codeToHtml(code, {
		lang: lang || 'text',
		meta: { __raw: meta },
		theme,
		colorReplacements: {
			'#1e1e2e': 'none'
		},
		transformers: [
			transformerNotationDiff(),
			transformerMetaHighlight(),
			transformerNotationHighlight()
		]
	});
}

// Serves /inspo.json and /github.json during `vite dev`, where the cloudflare
// worker (worker/index.js) that normally provides them doesn't run. Reads
// CONVEX_URL from .dev.vars and vars from wrangler.jsonc, and fetches straight
// from the sources (no KV cache).
function workerDev() {
	const wranglerVars = () =>
		JSON.parse(fs.readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, '')).vars;

	const handlers = {
		'/inspo.json': async () => {
			const { fetchInspo } = await import('./worker/index.js');
			const devVars = Object.fromEntries(
				fs
					.readFileSync('.dev.vars', 'utf8')
					.split('\n')
					.filter((line) => line.includes('='))
					.map((line) => {
						const i = line.indexOf('=');
						return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
					})
			);
			return fetchInspo(
				devVars.CONVEX_URL,
				wranglerVars()
					.INSPO_COLLECTIONS.split(',')
					.map((name) => name.trim())
			);
		},
		'/github.json': async () => {
			const { fetchGithub } = await import('./worker/index.js');
			return fetchGithub(wranglerVars().GITHUB_USERNAME);
		}
	};

	return {
		name: 'worker-dev',
		apply: 'serve',
		configureServer(server) {
			for (const [path, handler] of Object.entries(handlers)) {
				server.middlewares.use(path, async (req, res) => {
					res.setHeader('Content-Type', 'application/json');
					try {
						res.end(JSON.stringify(await handler()));
					} catch (err) {
						res.statusCode = 503;
						res.end(JSON.stringify({ error: err.message }));
					}
				});
			}
		}
	};
}

export default defineConfig({
	plugins: [
		enhancedImages(),
		standardMarkdown(),
		mdsvex({
			extensions: ['.md'],
			smart_punctuation: true,
			highlight
		}),
		sveltekit({
			adapter: adapter({
				fallback: '404.html'
			}),
			paths: {
				relative: false
			},
			inlineStyleThreshold: Infinity,
			onwarn(warning, defaultHandler) {
				// shiki makes code blocks focusable so they can be scrolled by keyboard
				if (
					warning.code === 'a11y_no_noninteractive_tabindex' &&
					warning.filename?.endsWith('.md')
				) {
					return;
				}
				defaultHandler(warning);
			}
		}),
		Icons({
			compiler: 'svelte'
		}),
		workerDev()
	],
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}']
	}
});
