# Bénédiction Biz IA — Spécification des abonnements et paiements

**Statut :** attribution automatique de Découverte configurée ; affichage de l'abonnement ajouté au tableau de bord ; intégration de paiement non activée.  
**Version :** 1.2 — 23 décembre 2026.

## 1. Offres commerciales proposées

| Code | Offre | Prix proposé | Période |
|---|---|---:|---|
| `discovery` | Découverte | 0 USD | Sans échéance |
| `essential` | Essentiel | 2 USD | 30 jours |
| `professional` | Professionnel | 4 USD | 30 jours |

Les prix sont des propositions de lancement, à valider sur le marché. Aucun paiement n'est actuellement activé.

## 2. Droits fonctionnels

| Fonction | Découverte | Essentiel | Professionnel |
|---|---:|---:|---:|
| Gestion des clients | Oui | Oui | Oui |
| Enregistrement des ventes | Oui | Oui | Oui |
| Gestion des dépenses | Oui | Oui | Oui |
| Tableau de bord financier | Oui | Oui | Oui |
| Rapports mensuels et annuels | Oui | Oui | Oui |
| Sauvegarde et restauration JSON | Oui | Oui | Oui |
| Export CSV clients/ventes/dépenses | Non | Oui | Oui |
| Gestion d'équipe | À développer | À développer | Prévue |
| Automatisations avancées | À développer | À développer | Prévues |

Les fonctions « gestion d'équipe » et « automatisations avancées » ne doivent pas être vendues comme disponibles avant leur réalisation et leurs tests.

## 3. Règles de cycle de vie

- Tout nouveau compte commence avec l'offre `discovery`.
- L'achat d'une formule payante est volontaire et renouvelé manuellement au lancement.
- Une période payante commence uniquement après confirmation authentifiée du paiement par le prestataire.
- La période initiale proposée est de 30 jours calendaires.
- Une transaction `pending` ou `failed` n'active jamais une formule payante.
- À l'expiration, l'offre revient à `discovery`; les données du compte ne sont ni supprimées ni rendues inaccessibles.
- Un remboursement confirmé doit être enregistré et traité selon une règle de révocation à définir dans le contrat marchand.
- Les montants en CDF doivent être affichés avant paiement avec un taux et une durée de validité clairement communiqués. Le taux de change ne doit pas être inventé ni figé sans source.

## 4. Architecture de données appliquée

La table `profiles` actuelle contient seulement `id`, `full_name` et `created_at`. Les tables `clients`, `sales` et `expenses` existent déjà et ont RLS activé.

Pour ne pas mélanger identité et historique financier, deux tables distinctes ont été créées :

### `subscriptions`
- `id` UUID, clé primaire.
- `user_id` UUID, référence à `auth.users`.
- `plan_code` : `discovery`, `essential`, `professional`.
- `status` : `active`, `expired`, `cancelled`, `pending`.
- `current_period_start`, `current_period_end`.
- `provider` et dates de création/mise à jour.

### `payments`
- `id` UUID, clé primaire.
- `user_id` UUID, référence à `auth.users`.
- `subscription_id` UUID, référence à `subscriptions`.
- `provider` (ex. SerdiPay), `provider_reference` unique.
- `operator` (Orange Money, Airtel Money, M-Pesa, Afrimoney).
- `amount` numérique positif et `currency` (`USD` ou `CDF`).
- `status` : `pending`, `paid`, `failed`, `refunded`.
- `created_at`, `paid_at`, et métadonnées minimales utiles à l'audit.

Les tables `public.subscriptions` et `public.payments` ont été créées sans toucher aux tables métier existantes. Les politiques RLS autorisent uniquement la lecture de ses propres lignes par un utilisateur connecté ; les écritures client sont interdites. Une fonction de déclenchement privée, non accessible aux rôles `anon` et `authenticated`, attribue automatiquement `discovery` à chaque nouvel utilisateur. Les trois comptes Auth déjà présents ont aussi reçu cette formule, sans écraser d'éventuelle ligne existante. Les détails d'intégration fournisseur restent à adapter à sa documentation officielle.

## 5. Sécurité obligatoire

1. Le navigateur ne doit jamais pouvoir marquer un paiement comme payé ni attribuer un abonnement payant.
2. Les clés secrètes SerdiPay et la clé Supabase `service_role` restent uniquement dans les secrets d'une fonction serveur sécurisée.
3. Une fonction serveur initie le paiement et enregistre d'abord une transaction en attente.
4. Le webhook doit vérifier l'authenticité de la notification selon la méthode documentée par SerdiPay.
5. La référence fournisseur doit être unique et les notifications répétées traitées de façon idempotente.
6. Le montant, la devise, l'opérateur, la référence et le statut doivent être vérifiés avant activation.
7. Les utilisateurs peuvent consulter uniquement leurs propres abonnements et paiements via RLS. Les écritures de statut financier sont réservées au serveur.
8. Les retours du navigateur et les captures d'écran ne constituent jamais une preuve de paiement.

## 6. Points à confirmer avec SerdiPay avant intégration

- Acceptation des startups et documents KYC requis.
- Disponibilité contractuelle de USD et CDF.
- Frais d'encaissement, conversion, retrait et éventuels frais fixes.
- Modes et délais de règlement au marchand.
- Documentation API, authentification, signature des webhooks et procédure de remboursement.
- Sandbox, opérateurs disponibles, plafonds et cas d'erreur.
- Entité juridique contractante et autorisations applicables.

## 7. État actuel vérifié

- L'application utilise GitHub Pages et Supabase Auth.
- Les fonctions clients, ventes, dépenses, rapports, sauvegarde/restauration et exports CSV sont présentes dans le code.
- Le socle d'abonnement est en place : les trois comptes Auth existants ont chacun une ligne `discovery` active.
- Le tableau de bord interroge `subscriptions` pour afficher la formule, le statut et l'échéance du compte connecté. Une date dépassée est signalée à l'écran, sans modifier automatiquement le statut en base.
- Un déclencheur `AFTER INSERT` distinct du déclencheur de profil attribue `discovery` aux futurs comptes. La fonction est dans le schéma privé et son exécution est interdite aux rôles client.
- `payments` est vide ; aucun paiement ni abonnement payant n'a été activé.
- Les tables métier `clients`, `sales` et `expenses` n'ont pas été modifiées.

## 8. Prochaine étape

Après réception et vérification des conditions SerdiPay, développer la fonction serveur de paiement, les webhooks authentifiés et les tests Sandbox. Ajouter l'affichage du plan actuel et de son échéance dans l'application, puis développer la fonction serveur de paiement. Ne pas activer les paiements réels avant les tests et la validation du contrat marchand.
