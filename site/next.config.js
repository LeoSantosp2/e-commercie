/** @type {import('next').NextConfig} */
const nextConfig = {
  // Serve os arquivos da API por esta origem, para o navegador não acessá-la
  async rewrites() {
    if (!process.env.API_URL) {
      throw new Error('API_URL is not set. See .env.example.');
    }

    return [
      {
        source: '/uploads/:storageKey',
        destination: new URL('/uploads/:storageKey', process.env.API_URL).href,
      },
    ];
  },
};

module.exports = nextConfig;
