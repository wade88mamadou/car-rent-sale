pipeline {
  agent any

  environment {
    REGISTRY = "your-registry"
    BACKEND_IMAGE = "${REGISTRY}/car-app-backend"
    FRONTEND_IMAGE = "${REGISTRY}/car-app-frontend"
    TAG = "${env.BUILD_NUMBER}"
  }

  stages {
    stage('Checkout') {
      steps { checkout scm }
    }

    stage('Build backend image') {
      steps {
        sh 'docker build -t $BACKEND_IMAGE:$TAG ./backend'
      }
    }

    stage('Build frontend image') {
      steps {
        sh 'docker build -t $FRONTEND_IMAGE:$TAG ./frontend_app'
      }
    }

    stage('Run backend checks') {
      steps {
        sh 'docker run --rm $BACKEND_IMAGE:$TAG python manage.py check'
      }
    }

    stage('Push images') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'docker-registry-creds', usernameVariable: 'REG_USER', passwordVariable: 'REG_PASS')]) {
          sh 'echo $REG_PASS | docker login $REGISTRY -u $REG_USER --password-stdin'
          sh 'docker push $BACKEND_IMAGE:$TAG'
          sh 'docker push $FRONTEND_IMAGE:$TAG'
        }
      }
    }

    stage('Deploy to Kubernetes') {
      steps {
        withCredentials([file(credentialsId: 'kubeconfig', variable: 'KUBECONFIG_FILE')]) {
          sh 'export KUBECONFIG=$KUBECONFIG_FILE && kubectl apply -f k8s/00-namespace.yaml'
          sh 'export KUBECONFIG=$KUBECONFIG_FILE && kubectl apply -f k8s/01-config.yaml'
          sh 'export KUBECONFIG=$KUBECONFIG_FILE && kubectl apply -f k8s/02-secret.yaml'
          sh 'export KUBECONFIG=$KUBECONFIG_FILE && kubectl apply -f k8s/10-postgres.yaml'

          // Update images in deployments (simple approach)
          sh "export KUBECONFIG=$KUBECONFIG_FILE && kubectl -n car-app set image deployment/backend backend=$BACKEND_IMAGE:$TAG || true"
          sh "export KUBECONFIG=$KUBECONFIG_FILE && kubectl -n car-app set image deployment/frontend frontend=$FRONTEND_IMAGE:$TAG || true"

          sh 'export KUBECONFIG=$KUBECONFIG_FILE && kubectl apply -f k8s/20-backend.yaml'
          sh 'export KUBECONFIG=$KUBECONFIG_FILE && kubectl apply -f k8s/30-frontend.yaml'
        }
      }
    }
  }
}
