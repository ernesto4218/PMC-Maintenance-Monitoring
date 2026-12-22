import adapter from '@sveltejs/adapter-node';

const config = {
	kit: {
		adapter: adapter(),
		csrf: {
			trustedOrigins: ['https://maintenance.putingmanokcorp.com']
		}
	}
};

export default config;
