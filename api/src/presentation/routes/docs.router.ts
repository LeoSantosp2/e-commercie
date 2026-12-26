import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';

import { generateOpenApiDocument } from '@/infrastructure/docs/openapi.document';

const router = Router();

router.get('/docs.json', (req, res) => res.json(generateOpenApiDocument()));
router.use(
  '/docs',
  swaggerUi.serve,
  swaggerUi.setup(null, { swaggerOptions: { url: '/api/docs.json' } }),
);

export default router;
