# Projeto de Computação em Nuvem: CI/CD com GitHub Actions e Minikube
## Feito por:
Felipe Pires Leonardi - 23013506  
Lucas Camargo Teixeira - 23011315  
Lucas Henrique Meng - 23003677  


## Como executar o projeto:
*Acesso à aplicação em http://localhost:8080*

### Setup automático (Windows/PowerShell):
```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1
```

### Setup manual:
1. Iniciar o cluster e ativar o Ingress Controller
```powershell
minikube start --driver=docker
minikube addons enable ingress
```
2. Construir as imagens localmente
```powershell
docker build -t minedle-db:dev ./database
docker build -t minedle-backend:dev ./backend
docker build -t minedle-frontend:dev ./frontend
```
3. Carregar as imagens para dentro do Minikube
```powershell
minikube image load minedle-db:dev
minikube image load minedle-backend:dev
minikube image load minedle-frontend:dev
```
4. Aguardar o Ingress ficar pronto e aplicar manifestos
```powershell
kubectl wait --namespace ingress-nginx --for=condition=ready pod --selector=app.kubernetes.io/component=controller --timeout=180s
kubectl apply -f kubernetes/
```
5. Conferir se os 5 Pods estão Running
```powershell
kubectl get pods
```
6. Abrir o túnel para acessar a aplicação
```powershell
kubectl port-forward -n ingress-nginx svc/ingress-nginx-controller 8080:80
```


### Para um ambiente configurado anteriormente:
```powershell
minikube start --driver=docker
kubectl port-forward -n ingress-nginx svc/ingress-nginx-controller 8080:80
```


### Para parar o cluster:
```powershell
minikube stop
```


### Para remover o cluster:
```powershell
minikube delete
```


## Testes e CI

| Tipo | Onde | Quantidade | O que testa |
|---|---|---|---|
| Unitários | `backend/tests/unit/board.test.js` | 13 | `mulberry32` e `generateBoard` (tamanho, nº de minas, determinismo) |
| Integração | `backend/tests/integration/api.test.js` | 4 | API + MySQL reais: tabuleiros, seed do dia salva no banco, placar |
| E2E | `frontend/tests/e2e/game.spec.js` | 3 | Navegador → Ingress → Frontend → Backend → MySQL (inclui jogo completo e placar) |

O workflow `.github/workflows/main.yml` roda a cada push/PR na `main`:
1. **unit-tests**: testes unitários (sem banco).
2. **minikube-tests**: sobe o Minikube no runner, builda as imagens, faz o deploy de `kubernetes/` e roda integração e E2E contra os Pods.

   
