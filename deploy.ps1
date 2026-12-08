$ErrorActionPreference = "Stop"
function Check { if ($LASTEXITCODE -ne 0) { throw "Comando falhou (codigo $LASTEXITCODE)" } }

Write-Host "1/6 - Iniciando Minikube e ativando Ingress..." -ForegroundColor Cyan
minikube start --driver=docker; Check
minikube addons enable ingress; Check

Write-Host "2/6 - Construindo imagens Docker..." -ForegroundColor Cyan
docker build -t minedle-db:dev ./database; Check
docker build -t minedle-backend:dev ./backend; Check
docker build -t minedle-frontend:dev ./frontend; Check

Write-Host "3/6 - Carregando imagens no Minikube..." -ForegroundColor Cyan
minikube image load minedle-db:dev; Check
minikube image load minedle-backend:dev; Check
minikube image load minedle-frontend:dev; Check

Write-Host "4/6 - Aguardando Ingress e aplicando manifestos..." -ForegroundColor Cyan
kubectl wait --namespace ingress-nginx --for=condition=ready pod --selector=app.kubernetes.io/component=controller --timeout=180s; Check
kubectl apply -f kubernetes/; Check

Write-Host "5/6 - Aguardando os Pods ficarem prontos..." -ForegroundColor Cyan
kubectl rollout status deployment/db --timeout=180s; Check
kubectl rollout status deployment/backend --timeout=180s; Check
kubectl rollout status deployment/frontend --timeout=180s; Check
kubectl get pods

Write-Host "6/6 - Tudo pronto, acesse o site em: http://localhost:8080" -ForegroundColor Green
kubectl port-forward -n ingress-nginx svc/ingress-nginx-controller 8080:80