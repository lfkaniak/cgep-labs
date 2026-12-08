[English (US)](lab-4-4.md) · **Português (Brasil)**

# Lab 4.4: A prova que se defende sozinha (cadeia de custódia)

> Escrito com o método Feynman: explicar de forma simples e depois conferir onde a explicação simples falha.

## Em uma frase

Cada execução agora lacra sua evidência com uma assinatura que diz quem a produziu e quando, guarda no cofre, e quem tiver acesso pode conferir que nada mudou.

## A imagem do dia a dia

Você entrega um envelope a um auditor. Vêm três perguntas: *É mesmo seu? Alguém abriu? Quando foi lacrado?*

- Um **lacre de cera** que só o seu escritório faz responde a primeira.
- Um lacre que **se rompe se algo lá dentro mudar** responde a segunda.
- O **livro de um cartório**, que você não consegue editar, responde a terceira.
- E um **cofre com trava de tempo** mantém o envelope lá até alguém pedir.

Aqui o lacre é uma assinatura digital feita sem nenhuma chave privada para guardar, o livro do cartório é um registro público chamado Rekor, e o cofre é o do [Lab 2.5](lab-2-5.pt-BR.md).

## Por que isso importa

Sem isso, a evidência é uma história contada por quem está sendo auditado. Com isso, o auditor roda um comando e não precisa acreditar na palavra de ninguém.

## O que foi construído

| Em palavras simples | Peça técnica | Arquivo |
|---|---|---|
| Lacrar e guardar | Um novo passo da esteira assina o pacote com o Cosign e o envia | [`grc-gate.yml`](../.github/workflows/grc-gate.yml) |
| O comando do auditor | Script com três conferências | [`verify-evidence.sh`](../scripts/verify-evidence.sh) |
| O cofre | Cofre com Object Lock, modo GOVERNANCE, 1 dia | [`evidence-vault/`](../terraform/primitives/evidence-vault/) |

## Como funciona, passo a passo

```
Arquivos de evidência ──> um pacote ──> hash ──> assinatura (identidade deste fluxo) ──> cofre ──> verificação
```

1. A esteira do [Lab 4.3](lab-4-3.pt-BR.md) produz os arquivos de evidência.
2. Eles são reunidos em um arquivo, e a impressão digital dele (SHA-256) é calculada.
3. O Cosign o assina usando a identidade do fluxo. Um certificado de vida curta é emitido e a assinatura é registrada no registro público.
4. Pacote, impressão digital, assinatura e recibo vão para o cofre.
5. O script de verificação baixa tudo e confere impressão digital, assinatura e retenção.

## Parte 1: o que o lab pede

| Exigência do lab | Resultado | Evidência |
|---|---|---|
| Esteira com assinatura, envio e decisão final do portão | ✅ [PR #3](https://github.com/lfkaniak/cgep-labs/pull/3), incorporado | [`grc-gate.yml`](../.github/workflows/grc-gate.yml) |
| Script de verificação, versionado e executável | ✅ Feito | [`verify-evidence.sh`](../scripts/verify-evidence.sh) |
| Um pacote assinado completo no cofre | ✅ Quatro arquivos da [execução 48114439417](https://github.com/lfkaniak/cgep-labs/actions/runs/48114439417) | [`receipt.json`](../evidence/lab-4-4/receipt.json) |
| A verificação tem sucesso | ✅ `CHAIN INTACT`, código de saída 0 | [`verify-ok.txt`](../evidence/lab-4-4/verify-ok.txt) |
| Um pacote adulterado é recusado | ✅ A impressão digital deixa de conferir e a assinatura é rejeitada | [`tamper-test.txt`](../evidence/lab-4-4/tamper-test.txt) |
| Texto relacionando as quatro propriedades | ✅ Feito | [`WRITEUP.md`](../WRITEUP.md) |

Executado em 08/12/2026.

### Onde me afastei do guia, e por quê

| Guia | Aqui | Motivo |
|---|---|---|
| O script aceita qualquer assinante (`.*`) | Só o fluxo `grc-gate` deste repositório, a partir da `main` ou de um pull request | Do contrário, a assinatura feita por qualquer outro repositório do GitHub seria aceita |
| A role pode ler, gravar e localizar o cofre inteiro | Só ler e gravar em `runs/`, removido depois do lab | Privilégio mínimo |
| Cosign 2.2.4, ação fixada por etiqueta | Cosign 3.1.3, ação fixada por commit | A mesma versão usada na verificação |

## Parte 2: pontos de atenção adicionais (extra, além do lab)

| Área | O que acontece | Como sei |
|---|---|---|
| 🔴 **O Object Lock não impede regravar** | O guia diz que o cofre recusa regravar um arquivo. Ele aceitou: criou uma nova versão. A versão original foi mantida | Testado em uma cópia, [`tamper-test.txt`](../evidence/lab-4-4/tamper-test.txt) |
| 🟠 O script lê a versão mais nova | Depois de uma regravação, a verificação falha mesmo com o original íntegro ainda lá. Ele não usa a versão registrada no recibo | O mesmo teste |
| 🟠 O recibo não é assinado | Quem puder gravar no cofre poderia trocá-lo | Leitura da esteira |
| 🟠 O commit do recibo é temporário | Em um pull request, ele aponta um commit de merge de teste que não está no histórico da `main` | Conferido no repositório |
| 🟠 Pull requests podem gravar evidência | Enquanto a permissão existir, uma execução de um ramo deste repositório poderia acrescentar versões em qualquer execução | Leitura da permissão e da política de confiança; não testado |
| 🟡 Um dia, e com chave mestra | Modo GOVERNANCE e 1 dia de retenção são configurações de laboratório | Ver [Lab 2.5](lab-2-5.pt-BR.md) |
| 🟡 Público e permanente | O registro da assinatura no registro público não pode ser removido | [`transparency-log.txt`](../evidence/lab-4-4/transparency-log.txt) |
| 🟡 Não testado | Um pacote assinado de uma execução *reprovada*, e uma assinatura feita por outro repositório (só foi testado exigir uma identidade diferente) | |

O que **não** ficou ativo: a permissão de gravação da role foi removida. Por isso, **novos pull requests vão reprovar no passo de assinatura** até o cofre e a permissão serem configurados de novo. A verificação falha fechada, o que é intencional.

## Glossário

| Termo | Significado |
|---|---|
| Cadeia de custódia | O registro que mostra quem produziu a prova e que ela não foi alterada |
| Assinatura digital | Um lacre matemático ligado a uma identidade |
| Cosign e Sigstore | Ferramentas e serviços públicos gratuitos para assinar sem administrar chaves |
| Rekor | O registro público do Sigstore, onde cada assinatura fica com a data e a hora |
| Hash (SHA-256) | A impressão digital de um arquivo |
| Object Lock | Recurso do S3 que impede remover uma versão de arquivo até uma data |
| Versão | O S3 guarda cada gravação do mesmo nome como uma cópia separada |

## Experimente

```bash
# precisa de acesso de leitura ao cofre e do Cosign instalado
bash scripts/verify-evidence.sh <run_id> --vault <nome-do-cofre> --profile default
```

O cofre do lab é temporário, então execuções passadas só podem ser verificadas enquanto ele existir.
