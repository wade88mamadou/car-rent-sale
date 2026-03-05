# Car Rent & Sale — Système réparti (Django + React + PostgreSQL)

## 1) Architecture cible (schéma)

```mermaid
flowchart LR
  U[Utilisateur (navigateur)] -->|HTTP| FE[Frontend (React/Nginx)]
  FE -->|REST / JSON| BE[Backend (Django REST)]
  BE -->|SQL| DB[(PostgreSQL)]
  BE -->|Fichiers| MEDIA[(Volume MEDIA: images)]
```

- **Frontend** : application React (Vite) servie via **Nginx**.
- **Backend** : API REST **Django REST Framework** (auth token).
- **Base** : **PostgreSQL**.
- **Stockage images** : dossier `MEDIA` monté en volume (Docker/K8s) pour les images de voitures.

## 2) Lancer en local (Docker Compose)

Prérequis : Docker Desktop (ou Docker Engine + Compose)

```bash
docker compose up -d --build
```

- API : `http://localhost:8000/api/ping/`
- Front : `http://localhost:3000`

> Si tu vois un ancien compte (ex: `midouadmin`) sur le front, c'est juste parce que **localStorage** contient encore un token. Clique **Logout** (ou vide le stockage du navigateur).

## 3) Variables d'environnement (backend)

- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`
- `DJANGO_DEBUG` : `1` ou `0`
- `DJANGO_ALLOWED_HOSTS` : liste séparée par virgules

## 4) Déploiement Kubernetes

Dossier : `k8s/`

```bash
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-config.yaml
kubectl apply -f k8s/02-secret.yaml
kubectl apply -f k8s/10-postgres.yaml
kubectl apply -f k8s/20-backend.yaml
kubectl apply -f k8s/30-frontend.yaml
```

> Remplace les images `your-registry/...` par ton registre (DockerHub/GitLab/Harbor).

## 5) Déploiement Ansible (VM)

Dossier : `ansible/`

1. Mets ton IP et user SSH dans `ansible/inventory.ini`
2. Mets l'URL git dans `ansible/deploy.yml`

```bash
ansible-playbook -i ansible/inventory.ini ansible/deploy.yml
```

## 6) CI/CD Jenkins

`Jenkinsfile` build & push les images puis applique les manifests K8s.

- Credentials attendus :
  - `docker-registry-creds` (username/password)
  - `kubeconfig` (fichier kubeconfig)
