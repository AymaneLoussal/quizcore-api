# QuizCore API

API REST de gestion des classes, des quiz, des tentatives et des corrections. NestJS 12, TypeScript, MongoDB (Mongoose).

Le parcours complet est en place, de l'inscription à la note finale. L'assistance IA, facultative dans le brief, n'est pas développée.

## Installation

Prérequis : Node.js 22.12 ou plus récent, et un serveur MongoDB.

1. Installer les paquets : `npm ci` (versions exactes de `package-lock.json`)
2. Copier `.env.example` vers `.env`
3. Remplir `JWT_SECRET` avec la valeur affichée par :
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
4. Démarrer : `npm run start:dev`

La documentation Swagger est servie sur <http://localhost:3000/docs>.

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `PORT` | Port HTTP | 3000 |
| `MONGODB_URI` | Adresse de la base MongoDB | obligatoire |
| `JWT_SECRET` | Secret de signature, 32 caractères minimum | obligatoire |
| `JWT_EXPIRES_IN` | Durée du jeton, en secondes | 3600 |

## Démonstration

`npm run seed` crée les données de démonstration. MongoDB doit être démarré.

| Compte | Rôle | Situation de départ |
| --- | --- | --- |
| `sara@demo.example.com` | Formateur | Une classe, un quiz mixte publié, un quiz en brouillon |
| `lina@demo.example.com` | Apprenant | Membre, avec une tentative à corriger |
| `adam@demo.example.com` | Apprenant | Invitation en attente |
| `yanis@demo.example.com` | Apprenant | Invitation refusée |

Le mot de passe des quatre comptes est `demo12345`. Relancer la commande remet ces données dans leur état de départ, sans toucher aux autres comptes. Les identifiants changent : il faut se reconnecter.

Parcours à suivre dans Swagger :

1. Sara se connecte (`POST /auth/login`) et colle son `accessToken` dans **Authorize**.
2. Elle retrouve sa classe (`GET /classes`) et ses invitations (`GET /classes/:classId/invitations`).
3. Adam se connecte, lit sa demande (`GET /invitations/me`) et l'accepte (`PATCH /invitations/:invitationId/accept`).
4. Adam lit le quiz (`GET /quizzes/:quizId`) : aucune bonne réponse n'apparaît. Il répond à tout (`POST /quizzes/:quizId/attempts`).
5. Sara ouvre la tentative (`GET /attempts/:attemptId`) : les QCM sont déjà notés. Elle note la réponse libre (`PATCH /attempts/:attemptId/answers/:questionId/grade`).
6. Adam consulte son résultat (`GET /attempts/me`).

Pour montrer aussi l'inscription et la création d'un quiz, partir de `POST /auth/register`. Le test `test/full-flow.e2e-spec.ts` suit ce parcours en entier.

## Architecture

```text
src/
  main.ts            démarrage
  app.module.ts      assemblage des modules
  app.setup.ts       validation globale, filtre d'erreurs, Swagger
  config/            lecture et contrôle du fichier .env
  common/            décorateurs, guards et filtre partagés
  auth/              inscription, connexion, JWT
  users/             comptes
  classes/           classes et membres
  invitations/       demandes internes
  quizzes/           quiz et questions imbriquées
  attempts/          tentatives et réponses
  grading/           correction et note finale
  seed/              données de démonstration
test/                tests de bout en bout
```

Dans un module, chaque fichier a un seul rôle :

- `*.module.ts` déclare ce que le module contient, importe et exporte.
- `*.controller.ts` reçoit la requête HTTP et appelle le service.
- `*.service.ts` porte les règles métier et accède à MongoDB.
- `schemas/` décrit les documents MongoDB et leurs index.
- `enums/` liste les valeurs autorisées (rôles, statuts, types).

### Trajet d'une requête

1. `JwtAuthGuard` vérifie le jeton (401). `@Public()` ouvre une route sans jeton.
2. `RolesGuard` compare le rôle à `@Roles(...)` (403).
3. `ValidationPipe` contrôle le corps de la requête avec le DTO (400).
4. Le controller appelle le service, qui vérifie l'appartenance (403) et le statut (409).
5. `DuplicateKeyFilter` transforme un doublon MongoDB en réponse 409.

### Dépendances entre modules

| Module | Utilise |
| --- | --- |
| Auth | Users |
| Invitations | Users, Classes |
| Quizzes | Classes |
| Grading | Quizzes |
| Attempts | Classes, Quizzes, Grading |

Le projet utilise les modules ES : les imports relatifs finissent par `.js`, même si le fichier est en `.ts`.

### Diagrammes UML

Les diagrammes de classes, de cas d'utilisation et de séquence sont dans [docs/README.md](docs/README.md).

## Endpoints

| Méthode et route | Accès | Effet |
| --- | --- | --- |
| `POST /auth/register` | Public | Crée un compte `TEACHER` ou `LEARNER` |
| `POST /auth/login` | Public | Renvoie un JWT et le profil |
| `GET /auth/me` | Connecté | Renvoie le profil |
| `POST /classes` | Formateur | Crée une classe et génère son code |
| `GET /classes` | Connecté | Liste les classes créées (formateur) ou rejointes (apprenant) |
| `GET /classes/:classId` | Propriétaire ou membre | Détail de la classe |
| `PATCH /classes/:classId` | Propriétaire | Modifie le nom ou la description |
| `GET /classes/:classId/members` | Propriétaire | Liste les membres |
| `POST /classes/:classId/invitations` | Propriétaire | Invite un apprenant par e-mail |
| `GET /classes/:classId/invitations` | Propriétaire | Liste les invitations et leur statut |
| `GET /invitations/me` | Apprenant | Liste ses demandes |
| `PATCH /invitations/:invitationId/accept` | Destinataire | Accepte et rejoint la classe |
| `PATCH /invitations/:invitationId/refuse` | Destinataire | Refuse, sans inscription |
| `POST /classes/:classId/quizzes` | Propriétaire | Crée un quiz en brouillon |
| `GET /classes/:classId/quizzes` | Propriétaire ou membre | Liste les quiz ; l'apprenant voit les quiz publiés |
| `GET /quizzes/:quizId` | Propriétaire ou membre | Détail ; l'apprenant ne reçoit pas les bonnes réponses |
| `PATCH /quizzes/:quizId` | Propriétaire | Modifie le titre ou la description d'un brouillon |
| `DELETE /quizzes/:quizId` | Propriétaire | Supprime un brouillon |
| `POST /quizzes/:quizId/questions` | Propriétaire | Ajoute une question QCM ou Explain |
| `PATCH /quizzes/:quizId/questions/:questionId` | Propriétaire | Modifie une question |
| `DELETE /quizzes/:quizId/questions/:questionId` | Propriétaire | Retire une question |
| `PATCH /quizzes/:quizId/publish` | Propriétaire | Publie le quiz et fige son contenu |
| `PATCH /quizzes/:quizId/close` | Propriétaire | Clôture les soumissions |
| `POST /quizzes/:quizId/attempts` | Membre | Soumet toutes les réponses, une seule fois |
| `GET /quizzes/:quizId/attempts` | Propriétaire | Liste les tentatives du quiz |
| `GET /attempts/me` | Apprenant | Liste ses tentatives, avec la note si elle est finale |
| `GET /attempts/:attemptId` | Auteur ou propriétaire | Détail de la tentative |
| `PATCH /attempts/:attemptId/answers/:questionId/grade` | Propriétaire | Note une réponse Explain |

La déconnexion se fait côté client, qui supprime le jeton.

## Commandes

| Commande | Effet |
| --- | --- |
| `npm run start:dev` | Démarre et recharge à chaque modification |
| `npm run build` | Compile dans `dist/` |
| `npm run seed` | Remet les données de démonstration à zéro |
| `npm test` | Tests unitaires |
| `npm run test:e2e` | Tests de bout en bout (MongoDB démarré) |

Les tests de bout en bout utilisent la base `quizcore_test`, qu'ils vident. Pour un autre serveur, définir `MONGODB_URI_TEST` avec une base dont le nom finit par `_test`.
