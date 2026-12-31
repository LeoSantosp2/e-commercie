/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // O padrão é 1 MB, e cada foto de produto, enviada sozinha, tem até 5 MB
    serverActions: { bodySizeLimit: '6mb' },
  },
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
