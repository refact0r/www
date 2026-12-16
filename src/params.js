import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	excludeRss: (param) => (param === 'rss.xml' ? undefined : param)
});
