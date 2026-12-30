import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from './demo-data.js';
import { seedDemo } from './seed-demo.js';

// Les mots de passe de démonstration sont publics : jamais en production.
if (process.env.NODE_ENV === 'production') {
  throw new Error('Données de démonstration refusées en production');
}

// Charge les modules sans ouvrir de port HTTP.
const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
try {
  await seedDemo(app);
  console.log(
    `Données de démonstration prêtes. Mot de passe : ${DEMO_PASSWORD}`,
  );
  for (const { email, role } of Object.values(DEMO_ACCOUNTS)) {
    console.log(`- ${role} : ${email}`);
  }
} finally {
  await app.close();
}
