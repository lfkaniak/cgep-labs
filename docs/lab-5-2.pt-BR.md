[English (US)](lab-5-2.md) · **Português (Brasil)**

# Lab 5.2: A conta que presta contas de si mesma

> Escrito com o método Feynman: explicar de forma simples e depois conferir onde a explicação simples falha.

## Em uma frase

Três serviços da própria AWS passam a registrar quem fez o quê, como cada recurso estava configurado e o que está fora do padrão, mesmo quando ninguém está publicando código.

## A imagem do dia a dia

Pense em um prédio:

- A **câmera da portaria** grava quem entrou e o que fez (CloudTrail).
- O **álbum de fotos dos apartamentos** mostra como cada um estava em cada data (AWS Config).
- O **vistoriador** compara tudo com uma lista de exigências e anota o que falhou (Security Hub).

A câmera ainda lacra as gravações de hora em hora, para que dê para perceber se alguém mexeu nelas.

## Por que isso importa

Os labs anteriores conferem mudanças **antes** de elas acontecerem. Quem altera algo direto no console passa por fora dessa conferência. Aqui a conta é observada continuamente, e o resultado sai em um formato que um auditor consegue ler.

## O que foi construído

| Em palavras simples | Peça técnica | Arquivo |
|---|---|---|
| Câmera | CloudTrail em várias regiões, com validação dos arquivos de log | [`cloudtrail.tf`](../terraform/baselines/aws/cloudtrail.tf) |
| Álbum | AWS Config registrando todos os tipos de recurso suportados | [`config.tf`](../terraform/baselines/aws/config.tf) |
| Vistoriador | Security Hub com NIST 800-53 Rev 5 e boas práticas da AWS (FSBP) | [`security_hub.tf`](../terraform/baselines/aws/security_hub.tf) |
| Tarja preta | Filtro que publica só uma lista fechada de campos | [`redact-findings.ts`](../scripts/redact-findings.ts) |

## Como funciona

```
Ações na conta ──> CloudTrail ──> depósito de logs + resumo assinado de hora em hora
Recursos       ──> AWS Config ──> Security Hub ──> achados ──> filtro ──> evidência
```

## Parte 1: o que o lab pede

| Exigência do lab | Resultado | Evidência |
|---|---|---|
| Trail gravando | ✅ `IsLogging: true` | [`verification.txt`](../evidence/lab-5-2/verification.txt) |
| Security Hub ativo com os dois padrões | ✅ Os dois em `READY` | [`verification.txt`](../evidence/lab-5-2/verification.txt) |
| Ao menos um achado em até 30 minutos | ✅ 35 achados: 22 falhas e 13 aprovações | [`findings-summary.json`](../evidence/lab-5-2/findings-summary.json) |
| Arquivo de achados capturado | ✅ Filtrado antes de entrar no repositório | [`security-hub-findings.json`](../evidence/lab-5-2/security-hub-findings.json) |
| Mapa de serviços para controles | ✅ Feito | [`README.md`](../terraform/baselines/aws/README.md) |
| Desligar o que cobra | ✅ Security Hub e Config destruídos no mesmo dia; o CloudTrail, depois da validação | [`teardown.txt`](../evidence/lab-5-2/teardown.txt) |
| Integridade dos logs (AU-10) | ✅ `validate-logs`: 2 de 2 resumos e 12 de 12 arquivos de log válidos, na primeira hora | [`log-validation.txt`](../evidence/lab-5-2/log-validation.txt) |

Executado em 08/12/2026.

### Onde me afastei do guia, e por quê

| Guia | Aqui | Motivo |
|---|---|---|
| Região `us-east-1` | `us-east-2` | A política da organização só permite essa região para estes serviços |
| Config opcional e sem código | `config.tf` escrito e aplicado | Sem ele, os dois padrões ficaram `INCOMPLETE` com o motivo `NO_AVAILABLE_CONFIGURATION_RECORDER` |
| Publicar a saída bruta do `get-findings` | Publicar só campos escolhidos | A saída bruta traz o número da conta e endereços de recursos |

## Parte 2: pontos de atenção adicionais (extra, além do lab)

| Área | O que acontece | Como sei |
|---|---|---|
| 🔴 **O tipo de conta pode impedir o lab** | Em uma conta criada pelo cadastro simplificado da AWS, no plano gratuito, Security Hub e GuardDuty são negados por políticas que a própria AWS gerencia e que o cliente não edita | Chamadas negadas, simulador de políticas e [documentação da AWS](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html) |
| 🔴 **Liberar não tem volta** | Foi preciso passar ao plano pago e depois [ativar os recursos avançados](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html). Os dois passos são irreversíveis, e o segundo remove o limite de gastos. Um alerta de orçamento avisa, mas não bloqueia | Documentação e execução |
| 🟠 A trava de região continua | Depois de liberar, as outras regiões testadas seguiram negadas | Simulador de políticas |
| 🟠 Config não é opcional na prática | O guia o trata como opcional, mas sem ele os padrões não ficam prontos | Estado dos padrões |
| 🟠 O estado dos padrões não se atualizou sozinho a tempo | Cerca de 9 minutos depois de ligar o Config ainda estavam `INCOMPLETE`. Reassinar os padrões resolveu em seguida. Não sei se bastaria esperar | `terraform apply -replace` |
| 🟠 O retrato é parcial | 35 achados cobrindo 31 controles, cerca de 20 minutos depois de prontos. O padrão NIST tem muito mais verificações; não é uma avaliação completa da conta | [`findings-summary.json`](../evidence/lab-5-2/findings-summary.json) |
| 🟠 Ligar não é atender o controle | Os serviços **apoiam** os controles. Alguém ainda precisa revisar os registros e tratar os achados | Leitura dos controles |
| 🟡 Várias regiões | A AWS aceitou o trail em várias regiões, mas não testei se eventos de outras regiões chegam | Não testado |
| 🟡 Os logs não são imutáveis | O depósito de logs do lab não usa Object Lock e aceita remoção forçada. A validação **detecta** alteração, não a impede | Leitura do código |
| 🟡 Custo real desconhecido | Os dados de cobrança chegam com atraso e não foram conferidos | |

## Palavras usadas

| Palavra | Significado |
|---|---|
| CloudTrail | Registro das ações feitas na conta |
| Resumo (digest) | Arquivo assinado que lista as impressões digitais dos logs de um período |
| AWS Config | Histórico de como cada recurso estava configurado |
| Security Hub | Reúne verificações automáticas e seus resultados |
| Achado (finding) | O resultado de uma verificação sobre um recurso |
| SCP | Política da organização que limita o que uma conta pode fazer |
| NIST 800-53 | Catálogo de controles de segurança do governo dos EUA |

## Experimente

```bash
cd terraform/baselines/aws
terraform init && terraform apply     # serviços cobrados enquanto ligados
terraform destroy                     # destrua no mesmo dia
```
